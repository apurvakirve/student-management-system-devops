const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

// GET /api/attendance/course/:id?date=YYYY-MM-DD
router.get('/course/:id', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    let query = supabase
      .from('attendance')
      .select('*, students(id, prn, first_name, last_name)')
      .eq('course_id', req.params.id);

    if (req.query.date) {
      query = query.eq('date', req.query.date);
    }

    const { data, error } = await query.order('date', { ascending: false });
    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/attendance/student/:id
router.get('/student/:id', authenticate, authorizeRoles('admin', 'faculty', 'student'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('attendance')
      .select('*, courses(id, course_code, course_name)')
      .eq('student_id', req.params.id)
      .order('date', { ascending: false });

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/attendance - Mark attendance (single or bulk array)
router.post('/', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    const records = Array.isArray(req.body.records) ? req.body.records : [req.body];
    const payload = records.map((r) => ({
      student_id: r.student_id,
      course_id: r.course_id,
      date: r.date,
      status: r.status,
      marked_by: req.user.id,
    }));

    const { data, error } = await supabase
      .from('attendance')
      .upsert(payload, { onConflict: 'student_id,course_id,date' })
      .select();

    if (error) return next(error);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
