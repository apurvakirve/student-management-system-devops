const courseService = require('../services/course.service');
const { sendSuccess } = require('../utils/api-response');

const createCourse = async (req, res, next) => {
  try {
    const course = await courseService.createCourse(req.body);
    return sendSuccess(res, 201, 'Course created successfully.', course);
  } catch (err) {
    next(err);
  }
};

const getCourses = async (req, res, next) => {
  try {
    const courses = await courseService.listCourses(req.user, req.query);
    return sendSuccess(res, 200, 'Courses retrieved successfully.', courses);
  } catch (err) {
    next(err);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const course = await courseService.getCourseById(req.params.id, req.user);
    return sendSuccess(res, 200, 'Course retrieved successfully.', course);
  } catch (err) {
    next(err);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const updated = await courseService.updateCourse(req.params.id, req.body);
    return sendSuccess(res, 200, 'Course updated successfully.', updated);
  } catch (err) {
    next(err);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    const deactivated = await courseService.deactivateCourse(req.params.id);
    return sendSuccess(res, 200, 'Course deactivated successfully.', deactivated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createCourse,
  getCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
};
