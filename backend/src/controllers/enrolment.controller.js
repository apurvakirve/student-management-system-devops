const enrolmentService = require('../services/enrolment.service');
const { sendSuccess } = require('../utils/api-response');

const enrolStudent = async (req, res, next) => {
  try {
    const enrolment = await enrolmentService.createEnrolment(req.body);
    return sendSuccess(res, 201, 'Student enrolled successfully.', enrolment);
  } catch (err) {
    next(err);
  }
};

const getEnrolments = async (req, res, next) => {
  try {
    const enrolments = await enrolmentService.listEnrolments(req.user, req.query);
    return sendSuccess(res, 200, 'Enrolments retrieved successfully.', enrolments);
  } catch (err) {
    next(err);
  }
};

const getStudentEnrolments = async (req, res, next) => {
  try {
    const enrolments = await enrolmentService.getEnrolmentsByStudent(
      req.params.id,
      req.user,
      req.query
    );
    return sendSuccess(res, 200, 'Student enrolments retrieved successfully.', enrolments);
  } catch (err) {
    next(err);
  }
};

const getCourseEnrolments = async (req, res, next) => {
  try {
    const enrolments = await enrolmentService.getEnrolmentsByCourse(req.params.id, req.user);
    return sendSuccess(res, 200, 'Course enrolments retrieved successfully.', enrolments);
  } catch (err) {
    next(err);
  }
};

const updateEnrolment = async (req, res, next) => {
  try {
    const updated = await enrolmentService.updateEnrolment(req.params.id, req.body);
    return sendSuccess(res, 200, 'Enrolment updated successfully.', updated);
  } catch (err) {
    next(err);
  }
};

const cancelEnrolment = async (req, res, next) => {
  try {
    const cancelled = await enrolmentService.cancelEnrolment(req.params.id);
    return sendSuccess(res, 200, 'Enrolment cancelled successfully.', cancelled);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  enrolStudent,
  getEnrolments,
  getStudentEnrolments,
  getCourseEnrolments,
  updateEnrolment,
  cancelEnrolment,
};
