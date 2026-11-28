const Scheme = require('../models/Scheme');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');
const { initialSchemes } = require('../data/seedData');

// @desc    Get all schemes with search and filters
// @route   GET /api/schemes
// @access  Public
exports.getSchemes = async (req, res) => {
  try {
    const {
      search,
      category,
      state,
      gender,
      occupation,
      maxIncome,
      sort = 'relevance',
      status = 'Active',
    } = req.query;

    let schemes = [];

    if (isMongoConnected()) {
      const query = {};
      if (status && status !== 'All') {
        query.status = status;
      }
      if (category && category !== 'All') {
        query.category = category;
      }
      if (state && state !== 'All' && state !== 'All India') {
        query.$or = [{ state: 'All India' }, { state: new RegExp(state, 'i') }];
      }
      if (gender && gender !== 'All') {
        query['eligibility.gender'] = { $in: ['All', gender] };
      }
      if (occupation && occupation !== 'All') {
        query['eligibility.occupation'] = { $in: ['All', new RegExp(occupation, 'i')] };
      }
      if (maxIncome) {
        query['eligibility.incomeLimit'] = { $gte: parseInt(maxIncome, 10) };
      }
      if (search) {
        query.$or = [
          { schemeName: new RegExp(search, 'i') },
          { description: new RegExp(search, 'i') },
          { keywords: new RegExp(search, 'i') },
          { category: new RegExp(search, 'i') },
        ];
      }

      schemes = await Scheme.find(query).lean();
    } else {
      // In-Memory Mode
      let list = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;

      schemes = list.filter((s) => {
        if (status && status !== 'All' && s.status !== status) return false;
        if (category && category !== 'All' && s.category !== category) return false;
        if (state && state !== 'All' && state !== 'All India') {
          if (s.state !== 'All India' && s.state.toLowerCase() !== state.toLowerCase()) {
            return false;
          }
        }
        if (gender && gender !== 'All') {
          if (s.eligibility.gender !== 'All' && s.eligibility.gender !== gender) {
            return false;
          }
        }
        if (occupation && occupation !== 'All') {
          if (
            s.eligibility.occupation !== 'All' &&
            !s.eligibility.occupation.toLowerCase().includes(occupation.toLowerCase())
          ) {
            return false;
          }
        }
        if (maxIncome && s.eligibility.incomeLimit < parseInt(maxIncome, 10)) {
          return false;
        }
        if (search) {
          const q = search.toLowerCase();
          const matchName = s.schemeName.toLowerCase().includes(q);
          const matchDesc = s.description.toLowerCase().includes(q);
          const matchCat = s.category.toLowerCase().includes(q);
          const matchKeys = (s.keywords || []).some((k) => k.toLowerCase().includes(q));
          if (!matchName && !matchDesc && !matchCat && !matchKeys) return false;
        }
        return true;
      });
    }

    // Sorting
    if (sort === 'deadline') {
      schemes.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
    } else if (sort === 'newest') {
      schemes.sort((a, b) => new Date(b.lastUpdated || b.createdAt) - new Date(a.lastUpdated || a.createdAt));
    } else if (sort === 'category') {
      schemes.sort((a, b) => a.category.localeCompare(b.category));
    }

    return res.json({
      success: true,
      count: schemes.length,
      data: schemes,
    });
  } catch (error) {
    console.error('Error fetching schemes:', error);
    res.status(500).json({ success: false, message: 'Server error retrieving schemes.', error: error.message });
  }
};

// @desc    Get single scheme by ID
// @route   GET /api/schemes/:id
// @access  Public
exports.getSchemeById = async (req, res) => {
  try {
    const { id } = req.params;
    let scheme = null;

    if (isMongoConnected()) {
      const query = [{ schemeId: String(id) }];
      if (String(id).match(/^[0-9a-fA-F]{24}$/)) query.push({ _id: id });
      scheme = await Scheme.findOne({ $or: query }).lean();
    } else {
      const list = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;
      scheme = list.find((s) => s.schemeId === id || s._id?.toString() === id);
    }

    if (!scheme) {
      return res.status(404).json({ success: false, message: 'Welfare scheme not found.' });
    }

    return res.json({
      success: true,
      data: scheme,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving scheme details.', error: error.message });
  }
};

// @desc    Create a new scheme (Admin)
// @route   POST /api/schemes
// @access  Private (Admin)
exports.createScheme = async (req, res) => {
  try {
    const schemeData = {
      ...req.body,
      schemeId: req.body.schemeId || 'SCHEME-' + Date.now().toString().slice(-6),
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    if (isMongoConnected()) {
      const newScheme = await Scheme.create(schemeData);
      return res.status(201).json({ success: true, message: 'Scheme created successfully.', data: newScheme });
    } else {
      const newScheme = {
        _id: memoryStore.generateId(),
        ...schemeData,
        createdAt: new Date(),
      };
      memoryStore.schemes.push(newScheme);
      return res.status(201).json({ success: true, message: 'Scheme created successfully.', data: newScheme });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error creating scheme.', error: error.message });
  }
};

// @desc    Update a scheme (Admin)
// @route   PUT /api/schemes/:id
// @access  Private (Admin)
exports.updateScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {
      ...req.body,
      lastUpdated: new Date().toISOString().split('T')[0],
    };

    if (isMongoConnected()) {
      const query = [{ schemeId: String(id) }];
      if (String(id).match(/^[0-9a-fA-F]{24}$/)) query.push({ _id: id });
      const updated = await Scheme.findOneAndUpdate(
        { $or: query },
        updates,
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, message: 'Scheme not found.' });
      return res.json({ success: true, message: 'Scheme updated successfully.', data: updated });
    } else {
      const idx = memoryStore.schemes.findIndex((s) => s.schemeId === id || s._id?.toString() === id);
      if (idx === -1) return res.status(404).json({ success: false, message: 'Scheme not found.' });
      memoryStore.schemes[idx] = { ...memoryStore.schemes[idx], ...updates };
      return res.json({ success: true, message: 'Scheme updated successfully.', data: memoryStore.schemes[idx] });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating scheme.', error: error.message });
  }
};

// @desc    Get upcoming schemes (announced but not yet open)
// @route   GET /api/schemes/upcoming
// @access  Public
exports.getUpcomingSchemes = async (req, res) => {
  try {
    let upcoming = [];
    if (isMongoConnected()) {
      upcoming = await Scheme.find({ status: 'Upcoming' }).sort({ applicationStartDate: 1, createdAt: -1 }).lean();
    } else {
      upcoming = (memoryStore.schemes || []).filter((s) => s.status === 'Upcoming');
    }
    return res.json({ success: true, count: upcoming.length, data: upcoming });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving upcoming schemes.', error: error.message });
  }
};

// @desc    Get newly added & recently published schemes
// @route   GET /api/schemes/new
// @access  Public
exports.getNewSchemes = async (req, res) => {
  try {
    let newSchemes = [];
    if (isMongoConnected()) {
      newSchemes = await Scheme.find({ status: { $in: ['Active', 'Upcoming', 'PUBLISHED'] } })
        .sort({ lastUpdated: -1, createdAt: -1 })
        .limit(8)
        .lean();
    } else {
      newSchemes = [...(memoryStore.schemes || [])]
        .sort((a, b) => new Date(b.lastUpdated || b.createdAt) - new Date(a.lastUpdated || a.createdAt))
        .slice(0, 8);
    }
    return res.json({ success: true, count: newSchemes.length, data: newSchemes });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving new schemes.', error: error.message });
  }
};

// @desc    Get eligible schemes for logged-in citizen
// @route   GET /api/schemes/eligible
// @access  Private (Citizen)
exports.getEligibleSchemes = async (req, res) => {
  try {
    const userProfile = req.user?.profile || {};
    const eligibilityAgent = require('../services/agents/eligibilityAgent');

    let allSchemes = [];
    if (isMongoConnected()) {
      allSchemes = await Scheme.find({ status: { $in: ['Active', 'Upcoming', 'PUBLISHED'] } }).lean();
    } else {
      allSchemes = (memoryStore.schemes || []).filter((s) => s.status !== 'Closed');
    }

    const results = allSchemes.map((scheme) => {
      const evalResult = eligibilityAgent.evaluateEligibility(userProfile, scheme);
      return {
        scheme,
        evaluation: evalResult,
      };
    });

    const eligible = results.filter((r) => r.evaluation.status === 'Eligible' || r.evaluation.status === 'Potentially Eligible');
    eligible.sort((a, b) => b.evaluation.confidenceScore - a.evaluation.confidenceScore);

    return res.json({
      success: true,
      count: eligible.length,
      data: eligible,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error evaluating citizen eligibility.', error: error.message });
  }
};

// @desc    Delete a scheme (Admin)
// @route   DELETE /api/schemes/:id
// @access  Private (Admin)
exports.deleteScheme = async (req, res) => {
  try {
    const { id } = req.params;

    if (isMongoConnected()) {
      const query = [{ schemeId: String(id) }];
      if (String(id).match(/^[0-9a-fA-F]{24}$/)) query.push({ _id: id });
      const deleted = await Scheme.findOneAndDelete({ $or: query });
      if (!deleted) return res.status(404).json({ success: false, message: 'Scheme not found.' });
      return res.json({ success: true, message: 'Scheme deleted successfully.' });
    } else {
      const initialLength = memoryStore.schemes.length;
      memoryStore.schemes = memoryStore.schemes.filter((s) => s.schemeId !== id && s._id?.toString() !== id);
      if (memoryStore.schemes.length === initialLength) {
        return res.status(404).json({ success: false, message: 'Scheme not found.' });
      }
      return res.json({ success: true, message: 'Scheme deleted successfully.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error deleting scheme.', error: error.message });
  }
};

