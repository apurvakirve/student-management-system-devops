const express = require('express');
const { supabase } = require('../config/supabase');
const { authenticate } = require('../middleware/auth.middleware');
const { authorizeRoles } = require('../middleware/role.middleware');

const router = express.Router();

// GET /api/announcements
router.get('/', authenticate, authorizeRoles('admin', 'faculty', 'student'), async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, profiles:created_by(full_name, role)')
      .order('created_at', { ascending: false });

    if (error) return next(error);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// POST /api/announcements
router.post('/', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    const { title, message, target_role } = req.body;
    const { data, error } = await supabase
      .from('announcements')
      .insert([{ title, message, target_role: target_role || 'all', created_by: req.user.id }])
      .select()
      .single();

    if (error) return next(error);
    res.status(201).json({ success: true, data });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/announcements/:id
router.delete('/:id', authenticate, authorizeRoles('admin', 'faculty'), async (req, res, next) => {
  try {
    const { error } = await supabase.from('announcements').delete().eq('id', req.params.id);
    if (error) return next(error);
    res.json({ success: true, message: 'Announcement deleted' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
