const studentService = require('../services/student.service');
const { sendSuccess } = require('../utils/api-response');

const registerStudent = async (req, res, next) => {
  try {
    const student = await studentService.createStudent(req.body);
    return sendSuccess(res, 201, 'Student registered successfully.', student);
  } catch (err) {
    next(err);
  }
};

const getAllStudents = async (req, res, next) => {
  try {
    const { search, department, semester, status, page, limit } = req.query;
    const result = await studentService.listStudents({
      search,
      department,
      semester,
      status,
      page,
      limit,
    });
    return sendSuccess(res, 200, 'Students retrieved successfully.', result.students, result.meta);
  } catch (err) {
    next(err);
  }
};

const getStudentById = async (req, res, next) => {
  try {
    const student = await studentService.getStudentById(req.params.id, req.user);
    return sendSuccess(res, 200, 'Student retrieved successfully.', student);
  } catch (err) {
    next(err);
  }
};

const updateStudent = async (req, res, next) => {
  try {
    const updated = await studentService.updateStudent(req.params.id, req.body);
    return sendSuccess(res, 200, 'Student updated successfully.', updated);
  } catch (err) {
    next(err);
  }
};

const deactivateStudent = async (req, res, next) => {
  try {
    const deactivated = await studentService.deactivateStudent(req.params.id);
    return sendSuccess(res, 200, 'Student deactivated successfully.', deactivated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  registerStudent,
  getAllStudents,
  getStudentById,
  updateStudent,
  deactivateStudent,
};
