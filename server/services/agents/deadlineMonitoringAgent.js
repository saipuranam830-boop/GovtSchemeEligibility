/**
 * Deadline Monitoring Agent
 * Evaluates application deadlines, calculates remaining days, and generates actionable alerts
 */

class DeadlineMonitoringAgent {
  monitorDeadlines(schemes = []) {
    const today = new Date();
    const alerts = [];

    const monitored = schemes.map((s) => {
      const deadlineDate = new Date(s.applicationDeadline || s.deadline || '2026-12-31');
      const startDate = s.applicationStartDate ? new Date(s.applicationStartDate) : null;
      const diffTime = deadlineDate - today;
      const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      let urgency = s.status || 'Active';
      let statusLabel = s.status || 'Active';

      // 1. Check if Upcoming
      if (startDate && startDate > today) {
        const daysToOpen = Math.ceil((startDate - today) / (1000 * 60 * 60 * 24));
        urgency = 'Upcoming';
        statusLabel = 'Upcoming';
        alerts.push({
          schemeId: s.schemeId,
          schemeName: s.schemeName,
          daysToOpen,
          urgency: 'Upcoming',
          type: 'UPCOMING_ANNOUNCEMENT',
          message: `🔔 ${s.schemeName} application cycle opens in ${daysToOpen} day(s) on ${s.applicationStartDate}.`,
          sourceUrl: s.sourceUrl || s.officialUrl,
        });
      } else if (daysRemaining <= 0) {
        urgency = 'Closed';
        statusLabel = 'Closed';
      } else if (daysRemaining <= 15) {
        urgency = 'Urgent';
        alerts.push({
          schemeId: s.schemeId,
          schemeName: s.schemeName,
          daysRemaining,
          urgency: 'High',
          type: 'DEADLINE_URGENT',
          message: `⚠️ Final call: Application for ${s.schemeName} closes in ${daysRemaining} day(s) (${s.applicationDeadline || s.deadline})!`,
          sourceUrl: s.sourceUrl || s.officialUrl,
        });
      } else if (daysRemaining <= 45) {
        urgency = 'Approaching';
        alerts.push({
          schemeId: s.schemeId,
          schemeName: s.schemeName,
          daysRemaining,
          urgency: 'Medium',
          type: 'DEADLINE_APPROACHING',
          message: `Upcoming deadline for ${s.schemeName}: ${daysRemaining} days remaining (${s.applicationDeadline || s.deadline}).`,
          sourceUrl: s.sourceUrl || s.officialUrl,
        });
      }

      return {
        schemeId: s.schemeId,
        schemeName: s.schemeName,
        category: s.category,
        deadline: s.applicationDeadline || s.deadline,
        applicationStartDate: s.applicationStartDate || null,
        daysRemaining: Math.max(0, daysRemaining),
        urgency,
        status: statusLabel,
        version: s.version || 1,
        sourceUrl: s.sourceUrl || s.officialUrl,
        applicationUrl: s.applicationUrl || s.officialUrl,
      };
    });

    // Sort by days remaining ascending (Upcoming & Active first)
    monitored.sort((a, b) => a.daysRemaining - b.daysRemaining);

    return {
      agentName: 'Deadline Monitoring Agent',
      totalMonitored: monitored.length,
      upcomingAlerts: alerts,
      deadlines: monitored,
    };
  }
}

module.exports = new DeadlineMonitoringAgent();

