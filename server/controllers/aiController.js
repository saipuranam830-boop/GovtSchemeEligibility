const agentOrchestrator = require('../services/agents/agentOrchestrator');
const AuditLog = require('../models/AuditLog');
const Document = require('../models/Document');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');

// @desc    Process citizen query with Agentic AI + RAG Workflow
// @route   POST /api/ai/chat
// @access  Public / Private
exports.chat = async (req, res) => {
  try {
    const { query, language = 'en', profile: bodyProfile } = req.body;

    if (!query || query.trim() === '') {
      return res.status(400).json({ success: false, message: 'Please provide a valid query or description.' });
    }

    const activeProfile = bodyProfile || req.user?.profile || {};
    const selectedLang = language || req.user?.language || 'en';

    // Retrieve user's verified documents if logged in
    let userDocuments = [];
    if (req.user) {
      if (isMongoConnected()) {
        userDocuments = await Document.find({ userId: req.user._id }).lean();
      } else {
        userDocuments = memoryStore.documents.filter((d) => d.userId?.toString() === req.user._id?.toString());
      }
    }

    // Execute Multi-Agent Workflow
    const result = await agentOrchestrator.processQuery({
      userQuery: query,
      existingProfile: activeProfile,
      userDocuments,
      language: selectedLang,
    });

    // Log query audit for research analytics
    const logData = {
      userId: req.user?._id || null,
      action: 'AI_AGENT_QUERY',
      details: {
        query,
        language: selectedLang,
        schemesFound: result.recommendations.length,
        durationMs: result.metrics.totalDurationMs,
      },
      ipAddress: req.ip || req.connection.remoteAddress,
      timestamp: new Date(),
    };

    if (isMongoConnected()) {
      AuditLog.create(logData).catch((e) => console.warn('Audit log error:', e.message));
    } else {
      memoryStore.auditLogs.push(logData);
    }

    return res.json(result);
  } catch (error) {
    console.error('AI Chat Agent error:', error);
    res.status(500).json({
      success: false,
      message: 'An error occurred during Agentic AI processing.',
      error: error.message,
    });
  }
};
