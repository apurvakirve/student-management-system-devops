const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

// GET /api/reports/course/:id
router.get('/course/:id', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('academic_records')
      .select('*, students(id, prn, first_name, last_name, department, semester)')
      .eq('course_id', req.params.id);

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// GET /api/reports/semester?semester=4
router.get('/semester', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    let query = supabase
      .from('academic_records')
      .select('*, students(id, prn, first_name, last_name, semester), courses(id, course_code, course_name)');

    if (req.query.semester) {
      query = query.eq('semester', Number(req.query.semester));
    }

    const { data, error } = await query;
    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
