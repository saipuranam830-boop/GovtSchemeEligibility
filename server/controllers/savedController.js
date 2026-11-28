const SavedScheme = require('../models/SavedScheme');
const Scheme = require('../models/Scheme');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');
const { initialSchemes } = require('../data/seedData');

// @desc    Get user's saved schemes
// @route   GET /api/saved
// @access  Private
exports.getSavedSchemes = async (req, res) => {
  try {
    const user = req.user;
    let saved = [];
    let allSchemes = [];

    if (isMongoConnected()) {
      saved = await SavedScheme.find({ userId: user._id }).lean();
      allSchemes = await Scheme.find().lean();
    } else {
      saved = memoryStore.savedSchemes.filter((s) => s.userId?.toString() === user._id.toString());
      allSchemes = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;
    }

    const merged = saved.map((item) => {
      const schemeDetails = allSchemes.find((s) => s.schemeId === item.schemeId || s._id?.toString() === item.schemeId);
      return {
        _id: item._id,
        schemeId: item.schemeId,
        savedAt: item.savedAt,
        applicationStatus: item.applicationStatus || 'Not Started',
        notes: item.notes || '',
        referenceNumber: item.referenceNumber || '',
        scheme: schemeDetails || null,
      };
    });

    return res.json({
      success: true,
      count: merged.length,
      data: merged,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving saved schemes.', error: error.message });
  }
};

// @desc    Save a scheme
// @route   POST /api/saved/:schemeId
// @access  Private
exports.saveScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const { notes, applicationStatus } = req.body;
    const user = req.user;

    if (isMongoConnected()) {
      const existing = await SavedScheme.findOne({ userId: user._id, schemeId });
      if (existing) {
        if (notes !== undefined) existing.notes = notes;
        if (applicationStatus !== undefined) existing.applicationStatus = applicationStatus;
        await existing.save();
        return res.json({ success: true, message: 'Saved scheme updated.', data: existing });
      }

      const newSaved = await SavedScheme.create({
        userId: user._id,
        schemeId,
        notes: notes || '',
        applicationStatus: applicationStatus || 'Not Started',
      });
      return res.status(201).json({ success: true, message: 'Scheme bookmarked successfully.', data: newSaved });
    } else {
      const existing = memoryStore.savedSchemes.find(
        (s) => s.userId?.toString() === user._id.toString() && s.schemeId === schemeId
      );
      if (existing) {
        if (notes !== undefined) existing.notes = notes;
        if (applicationStatus !== undefined) existing.applicationStatus = applicationStatus;
        return res.json({ success: true, message: 'Saved scheme updated.', data: existing });
      }

      const newSaved = {
        _id: memoryStore.generateId(),
        userId: user._id,
        schemeId,
        notes: notes || '',
        applicationStatus: applicationStatus || 'Not Started',
        savedAt: new Date(),
      };
      memoryStore.savedSchemes.push(newSaved);
      return res.status(201).json({ success: true, message: 'Scheme bookmarked successfully.', data: newSaved });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error saving scheme.', error: error.message });
  }
};

// @desc    Remove saved scheme
// @route   DELETE /api/saved/:schemeId
// @access  Private
exports.removeSavedScheme = async (req, res) => {
  try {
    const { schemeId } = req.params;
    const user = req.user;

    if (isMongoConnected()) {
      await SavedScheme.findOneAndDelete({ userId: user._id, schemeId });
    } else {
      memoryStore.savedSchemes = memoryStore.savedSchemes.filter(
        (s) => !(s.userId?.toString() === user._id.toString() && s.schemeId === schemeId)
      );
    }

    return res.json({ success: true, message: 'Scheme removed from saved list.' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error removing saved scheme.', error: error.message });
  }
};
