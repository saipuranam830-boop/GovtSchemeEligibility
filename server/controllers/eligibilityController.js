const eligibilityAgent = require('../services/agents/eligibilityAgent');
const Scheme = require('../models/Scheme');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');
const { initialSchemes } = require('../data/seedData');

// @desc    Check eligibility for a single scheme or all schemes
// @route   POST /api/eligibility/check
// @access  Public / Private
exports.checkEligibility = async (req, res) => {
  try {
    const { schemeId, profile } = req.body;

    // Use passed profile or logged-in user profile
    const activeProfile = profile || req.user?.profile || {};

    let schemes = [];
    if (isMongoConnected()) {
      if (schemeId) {
        const query = [{ schemeId: String(schemeId) }];
        if (String(schemeId).match(/^[0-9a-fA-F]{24}$/)) {
          query.push({ _id: schemeId });
        }
        schemes = await Scheme.find({ $or: query }).lean();
      } else {
        schemes = await Scheme.find({
          status: { $in: ['Active', 'PUBLISHED', 'active', null] },
        }).lean();
        if (schemes.length === 0) {
          schemes = await Scheme.find({ status: { $ne: 'Closed' } }).lean();
        }
      }
    } else {
      const list = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;
      if (schemeId) {
        schemes = list.filter((s) => s.schemeId === schemeId || s._id?.toString() === schemeId);
      } else {
        schemes = list.filter((s) => s.status !== 'Closed');
      }
    }

    if (schemes.length === 0) {
      return res.status(404).json({ success: false, message: 'No active welfare schemes found to evaluate.' });
    }

    const evaluations = schemes.map((scheme) => {
      const evaluation = eligibilityAgent.evaluateEligibility(activeProfile, scheme);
      return {
        scheme: {
          schemeId: scheme.schemeId,
          schemeName: scheme.schemeName,
          category: scheme.category,
          government: scheme.government,
          state: scheme.state,
          benefits: scheme.benefits,
          documentsRequired: scheme.documentsRequired,
          applicationUrl: scheme.applicationUrl,
          deadline: scheme.deadline,
          sourceName: scheme.sourceName,
        },
        evaluation,
      };
    });

    // Summary counts
    const eligibleCount = evaluations.filter((e) => e.evaluation.status === 'Eligible').length;
    const potentiallyCount = evaluations.filter((e) => e.evaluation.status === 'Potentially Eligible').length;
    const notEligibleCount = evaluations.filter((e) => e.evaluation.status === 'Not Eligible').length;
    const needInfoCount = evaluations.filter((e) => e.evaluation.status === 'More Information Required').length;

    return res.json({
      success: true,
      evaluatedProfile: activeProfile,
      totalEvaluated: evaluations.length,
      summary: {
        eligibleCount,
        potentiallyCount,
        notEligibleCount,
        needInfoCount,
      },
      results: schemeId && evaluations.length === 1 ? evaluations[0] : evaluations,
      disclaimer: 'Based on the available eligibility criteria, you appear potentially eligible. Final approval remains with the relevant government department.',
    });
  } catch (error) {
    console.error('Eligibility check error:', error);
    res.status(500).json({ success: false, message: 'Error checking eligibility.', error: error.message });
  }
};
