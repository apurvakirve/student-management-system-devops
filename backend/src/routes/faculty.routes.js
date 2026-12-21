const express = require('express');
const { supabase, supabaseAdmin } = require('../config/supabase');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

// GET /api/faculty/me - Get current faculty profile
router.get('/me', authenticate, authorizeRoles('faculty', 'admin'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('faculty')
      .select('*, profiles:id(email, full_name, role, is_active)')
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
      .select('*, profiles:id(email, full_name, role, is_active)')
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
    let { id, faculty_code, department, assigned_courses, email, full_name } = req.body;

    // Provision Supabase Auth user with default password if email is provided and supabaseAdmin is configured
    if (!id && email && supabaseAdmin) {
      const defaultPassword = process.env.DEFAULT_USER_PASSWORD || 'Student@123';
      const { data: authData, error: authErr } = await supabaseAdmin.auth.admin.createUser({
        email,
        password: defaultPassword,
        email_confirm: true,
      });
      if (authErr) return next(authErr);
      id = authData.user.id;

      const { error: profileErr } = await supabaseAdmin
        .from('profiles')
        .upsert([{ id, email, full_name: full_name || email, role: 'faculty', is_active: true }]);
      if (profileErr) return next(profileErr);
    }

    const code = faculty_code || `FAC-${Date.now().toString().slice(-6)}`;
    const { data, error } = await supabase
      .from('faculty')
      .insert([{ id, faculty_code: code, department, assigned_courses: assigned_courses || [] }])
      .select()
      .single();

    if (error) return next(error);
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
