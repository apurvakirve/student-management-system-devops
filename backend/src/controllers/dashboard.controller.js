const dashboardService = require('../services/dashboard.service');
const { sendSuccess } = require('../utils/api-response');

const getAdminDashboard = async (req, res, next) => {
  try {
    const data = await dashboardService.getAdminDashboard();
    return sendSuccess(res, 200, 'Admin dashboard retrieved successfully.', data);
  } catch (err) {
    next(err);
  }
};

const getFacultyDashboard = async (req, res, next) => {
  try {
    const data = await dashboardService.getFacultyDashboard(req.user.id);
    return sendSuccess(res, 200, 'Faculty dashboard retrieved successfully.', data);
  } catch (err) {
    next(err);
  }
};

const getStudentDashboard = async (req, res, next) => {
  try {
    const data = await dashboardService.getStudentDashboard(req.user.id);
    return sendSuccess(res, 200, 'Student dashboard retrieved successfully.', data);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAdminDashboard,
  getFacultyDashboard,
  getStudentDashboard,
};
