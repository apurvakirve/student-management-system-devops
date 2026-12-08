const facultyCourseService = require('../services/faculty-course.service');
const { sendSuccess } = require('../utils/api-response');

const assignFaculty = async (req, res, next) => {
  try {
    const assignment = await facultyCourseService.assignFacultyToCourse(req.body);
    return sendSuccess(res, 201, 'Faculty assigned to course successfully.', assignment);
  } catch (err) {
    next(err);
  }
};

const getFacultyCourses = async (req, res, next) => {
  try {
    const assignments = await facultyCourseService.listFacultyCourses(req.user);
    return sendSuccess(res, 200, 'Faculty course assignments retrieved successfully.', assignments);
  } catch (err) {
    next(err);
  }
};

const removeAssignment = async (req, res, next) => {
  try {
    const removed = await facultyCourseService.removeFacultyAssignment(req.params.id);
    return sendSuccess(res, 200, 'Faculty assignment removed successfully.', removed);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  assignFaculty,
  getFacultyCourses,
  removeAssignment,
};
