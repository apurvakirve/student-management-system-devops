const { nodeEnv } = require('../config/environment');

/**
 * Health-check controller.
 * Returns basic server status, active environment, and current ISO timestamp.
 */
const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Student Management Backend is running',
    environment: nodeEnv,
    timestamp: new Date().toISOString(),
  });
};

module.exports = {
  getHealth,
};
