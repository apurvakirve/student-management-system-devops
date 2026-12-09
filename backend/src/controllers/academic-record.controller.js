const academicRecordService = require('../services/academic-record.service');
const { sendSuccess } = require('../utils/api-response');

const createRecord = async (req, res, next) => {
  try {
    const record = await academicRecordService.createAcademicRecord(req.body, req.user);
    return sendSuccess(res, 201, 'Academic record created successfully.', record);
  } catch (err) {
    next(err);
  }
};

const getRecords = async (req, res, next) => {
  try {
    const records = await academicRecordService.listAcademicRecords(req.user, req.query);
    return sendSuccess(res, 200, 'Academic records retrieved successfully.', records);
  } catch (err) {
    next(err);
  }
};

const getRecordById = async (req, res, next) => {
  try {
    const record = await academicRecordService.getAcademicRecordById(req.params.id, req.user);
    return sendSuccess(res, 200, 'Academic record retrieved successfully.', record);
  } catch (err) {
    next(err);
  }
};

const getStudentRecords = async (req, res, next) => {
  try {
    const records = await academicRecordService.getAcademicRecordsByStudent(
      req.params.id,
      req.user,
      req.query
    );
    return sendSuccess(res, 200, 'Student academic records retrieved successfully.', records);
  } catch (err) {
    next(err);
  }
};

const updateRecord = async (req, res, next) => {
  try {
    const updated = await academicRecordService.updateAcademicRecord(
      req.params.id,
      req.body,
      req.user
    );
    return sendSuccess(res, 200, 'Academic record updated successfully.', updated);
  } catch (err) {
    next(err);
  }
};

module.exports = {
  createRecord,
  getRecords,
  getRecordById,
  getStudentRecords,
  updateRecord,
};
