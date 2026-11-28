/**
 * Pipeline Controller
 * Exposes Administrative APIs for Source Monitoring, AI Information Extraction Review,
 * Scheme Approval, and RAG Knowledge Vector Store Synchronization.
 */

const pipeline = require('../services/pipeline/schemeUpdatePipeline');
const sourceMonitor = require('../services/pipeline/sourceMonitorService');
const SchemeSource = require('../models/SchemeSource');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');

// @desc    Trigger immediate live scan of official government sources
// @route   POST /api/admin/pipeline/check-now
// @access  Private (Admin)
exports.runLiveScan = async (req, res) => {
  try {
    const results = await pipeline.triggerScan();
    return res.json({
      success: true,
      message: `Government source scan completed. Discovered ${results.newSchemesFound} new schemes and ${results.updatesFound} updates.`,
      results,
    });
  } catch (error) {
    console.error('Error running live source scan:', error);
    res.status(500).json({ success: false, message: 'Error executing government source scan.', error: error.message });
  }
};

// @desc    Get all monitored official government sources
// @route   GET /api/admin/pipeline/sources
// @access  Private (Admin)
exports.getMonitoredSources = async (req, res) => {
  try {
    const sources = await sourceMonitor.getSources();
    return res.json({
      success: true,
      count: sources.length,
      data: sources,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching monitored sources.', error: error.message });
  }
};

// @desc    Add a new official government source
// @route   POST /api/admin/pipeline/sources
// @access  Private (Admin)
exports.addSource = async (req, res) => {
  try {
    const created = await sourceMonitor.addSource(req.body);
    return res.status(201).json({
      success: true,
      message: 'Government source successfully added to monitoring pipeline.',
      data: created,
    });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
};

// @desc    Toggle active state or edit a monitored source
// @route   PUT /api/admin/pipeline/sources/:id
// @access  Private (Admin)
exports.updateSource = async (req, res) => {
  try {
    const { id } = req.params;
    if (isMongoConnected()) {
      const updated = await SchemeSource.findByIdAndUpdate(id, req.body, { new: true });
      return res.json({ success: true, message: 'Source updated successfully.', data: updated });
    } else {
      const idx = (memoryStore.schemeSources || []).findIndex((s) => s._id === id || s.id === id);
      if (idx !== -1) {
        memoryStore.schemeSources[idx] = { ...memoryStore.schemeSources[idx], ...req.body };
        return res.json({ success: true, message: 'Source updated successfully.', data: memoryStore.schemeSources[idx] });
      }
      return res.status(404).json({ success: false, message: 'Source not found.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating source.', error: error.message });
  }
};

// @desc    Get schemes awaiting administrative review
// @route   GET /api/admin/pipeline/pending
// @access  Private (Admin)
exports.getPendingReviews = async (req, res) => {
  try {
    const pending = await pipeline.getPendingReviews();
    const formatted = pending.map((p) => {
      const obj = p.toObject ? p.toObject() : { ...p };
      obj.extractedData = obj.extractedSchemeData || obj.extractedData || {};
      return obj;
    });
    return res.json({
      success: true,
      count: formatted.length,
      data: formatted,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving pending schemes.', error: error.message });
  }
};

// @desc    Get complete scheme updates history
// @route   GET /api/admin/pipeline/history
// @access  Private (Admin)
exports.getUpdateHistory = async (req, res) => {
  try {
    const history = await pipeline.getUpdateHistory();
    return res.json({
      success: true,
      count: history.length,
      data: history,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error retrieving update history.', error: error.message });
  }
};

// @desc    Approve and publish candidate scheme to MongoDB & RAG
// @route   POST /api/admin/pipeline/approve/:id
// @access  Private (Admin)
exports.approveScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const adminUser = req.user?.fullName || 'Dr. Suresh Kumar (Admin)';
    const result = await pipeline.approveSchemeUpdate(id, adminUser);
    return res.json(result);
  } catch (error) {
    console.error('Approval error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Reject scheme update
// @route   POST /api/admin/pipeline/reject/:id
// @access  Private (Admin)
exports.rejectScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const adminUser = req.user?.fullName || 'Dr. Suresh Kumar (Admin)';
    const { reason } = req.body;
    const result = await pipeline.rejectSchemeUpdate(id, adminUser, reason);
    return res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Edit pending scheme details before approval
// @route   PUT /api/admin/pipeline/edit/:id
// @access  Private (Admin)
exports.editPendingScheme = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pipeline.editPendingScheme(id, req.body);
    return res.json(result);
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Get pipeline statistics
// @route   GET /api/admin/pipeline/stats
// @access  Private (Admin)
exports.getPipelineStats = async (req, res) => {
  try {
    const stats = await pipeline.getPipelineStatistics();
    return res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error fetching pipeline statistics.', error: error.message });
  }
};
