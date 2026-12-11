module.exports = (defaultRole, defaultUserId) => ({
  authenticate: (req, res, next) => {
    const role = req.headers['x-test-role'] || defaultRole;
    const userId = req.headers['x-test-user-id'] || defaultUserId;
    req.user = { id: userId, role, is_active: true };
    next();
  },
});
