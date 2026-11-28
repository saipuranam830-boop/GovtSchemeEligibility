const Scheme = require('../models/Scheme');
const User = require('../models/User');
const deadlineMonitoringAgent = require('../services/agents/deadlineMonitoringAgent');
const memoryStore = require('../config/memoryStore');
const { isMongoConnected } = require('../config/db');
const { initialSchemes } = require('../data/seedData');

// @desc    Get all monitored deadlines and upcoming urgent alerts
// @route   GET /api/deadlines
// @access  Public
exports.getDeadlines = async (req, res) => {
  try {
    let schemes = [];
    if (isMongoConnected()) {
      schemes = await Scheme.find({ status: { $ne: 'Closed' } }).lean();
    } else {
      schemes = memoryStore.schemes.length > 0 ? memoryStore.schemes : initialSchemes;
    }

    const report = deadlineMonitoringAgent.monitorDeadlines(schemes);

    return res.json({
      success: true,
      data: report,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error monitoring deadlines.', error: error.message });
  }
};

// @desc    Toggle user deadline notification preferences
// @route   POST /api/deadlines/notifications
// @access  Private
exports.toggleNotifications = async (req, res) => {
  try {
    const user = req.user;
    const { enabled } = req.body;

    const newStatus = enabled !== undefined ? Boolean(enabled) : !user.notificationsEnabled;

    if (isMongoConnected()) {
      const dbUser = await User.findById(user._id);
      if (dbUser) {
        dbUser.notificationsEnabled = newStatus;
        await dbUser.save();
      }
    } else {
      const memUser = memoryStore.users.find((u) => u._id.toString() === user._id.toString());
      if (memUser) {
        memUser.notificationsEnabled = newStatus;
      }
    }

    return res.json({
      success: true,
      message: `Deadline notifications ${newStatus ? 'enabled' : 'disabled'} successfully.`,
      notificationsEnabled: newStatus,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error updating notification settings.', error: error.message });
  }
};
