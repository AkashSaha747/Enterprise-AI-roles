const DashboardService = require('../services/dashboard.service');

const DashboardController = {
  async getStats(req, res) {
    const stats = await DashboardService.getStats();
    res.json({ success: true, data: stats });
  },

  async docsByStatus(req, res) {
    const data = await DashboardService.getDocumentsByStatus();
    res.json({ success: true, data });
  },

  async approvalsTimeline(req, res) {
    const { days = 30 } = req.query;
    const data = await DashboardService.getApprovalsTimeline({ days: parseInt(days) });
    res.json({ success: true, data });
  },

  async userActivity(req, res) {
    const { days = 30 } = req.query;
    const data = await DashboardService.getUserActivity({ days: parseInt(days) });
    res.json({ success: true, data });
  },

  async processingTimes(req, res) {
    const data = await DashboardService.getProcessingTimes();
    res.json({ success: true, data });
  },
};

module.exports = DashboardController;
