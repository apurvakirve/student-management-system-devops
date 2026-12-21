const authService = require('../services/auth.service');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      const error = new Error('Email and password are required.');
      error.statusCode = 400;
      return next(error);
    }

    const result = await authService.loginUser(email, password);
    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

const logout = async (req, res, next) => {
  try {
    await authService.logoutUser();
    res.status(200).json({
      success: true,
      message: 'Logged out successfully.',
    });
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { email } = req.body;

    if (!email) {
      const error = new Error('Email is required.');
      error.statusCode = 400;
      return next(error);
    }

    await authService.resetPassword(email);
    res.status(200).json({
      success: true,
      message: 'Password reset instructions sent if the email exists.',
    });
  } catch (err) {
    next(err);
  }
};

const getMe = (req, res) => {
  res.status(200).json({
    success: true,
    data: req.user,
  });
};

const getProfile = async (req, res, next) => {
  try {
    const profile = await authService.getUserProfile(req.user, req.supabase);
    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { new_password: newPassword } = req.body;
    if (!newPassword) {
      const error = new Error('new_password is required.');
      error.statusCode = 400;
      return next(error);
    }

    const profile = await authService.changePassword(req.user.id, newPassword);
    return res.status(200).json({
      success: true,
      message: 'Password changed successfully.',
      data: profile,
    });
  } catch (err) {
    next(err);
  }
};

const updateAccountStatus = async (req, res, next) => {
  try {
    const { userId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      const error = new Error('isActive must be a boolean value.');
      error.statusCode = 400;
      return next(error);
    }

    const updatedUser = await authService.updateUserStatus(userId, isActive, req.supabase);
    res.status(200).json({
      success: true,
      message: `Account ${isActive ? 'activated' : 'deactivated'} successfully.`,
      data: updatedUser,
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  login,
  logout,
  resetPassword,
  getMe,
  getProfile,
  changePassword,
  updateAccountStatus,
};
