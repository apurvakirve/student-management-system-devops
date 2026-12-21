const express = require('express');
const { supabase } = require('../config/supabase');
const facultyService = require('../services/faculty.service');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

// GET /api/faculty/me - Get current faculty profile
router.get('/me', authenticate, authorizeRoles('faculty', 'admin'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('faculty')
      .select('*, profiles!faculty_id_fkey(email, full_name, role, is_active)')
      .eq('id', req.user.id)
      .single();

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/faculty/me - Update current faculty profile
router.put('/me', authenticate, authorizeRoles('faculty', 'admin'), async (req, res, next) => {
  try {
    const { department, assigned_courses } = req.body;
    const { data, error } = await supabase
      .from('faculty')
      .update({ department, assigned_courses })
      .eq('id', req.user.id)
      .select()
      .single();

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/faculty - List all faculty
router.get('/', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('faculty')
      .select('*, profiles!faculty_id_fkey(email, full_name, role, is_active)')
      .order('created_at', { ascending: false });

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/faculty - Create faculty record (Admin only)
router.post('/', authenticate, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { email, full_name: fullName, faculty_code: facultyCode, department, password } = req.body;
    if (
      typeof email !== 'string' ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof fullName !== 'string' ||
      !fullName.trim() ||
      typeof facultyCode !== 'string' ||
      !facultyCode.trim() ||
      typeof department !== 'string' ||
      !department.trim()
    ) {
      const error = new Error('Valid email, full_name, faculty_code, and department are required.');
      error.statusCode = 400;
      return next(error);
    }

    if (password !== undefined && (typeof password !== 'string' || password.trim().length < 8)) {
      const error = new Error('Login password must be at least 8 characters.');
      error.statusCode = 400;
      return next(error);
    }

    const data = await facultyService.createFaculty(req.body);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// PUT /api/faculty/:id - Update faculty record (Admin only)
router.put('/:id', authenticate, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { faculty_code, department, assigned_courses } = req.body;
    const { data, error } = await supabase
      .from('faculty')
      .update({ faculty_code, department, assigned_courses })
      .eq('id', req.params.id)
      .select()
      .single();

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/faculty/:id - Delete faculty record (Admin only)
router.delete('/:id', authenticate, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const { error } = await supabase.from('faculty').delete().eq('id', req.params.id);
    if (error) return next(error);
    res.json({ success: true, message: 'Faculty deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
