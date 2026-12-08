/**
 * Runs a validator function against req.body and forwards a 400 error if invalid.
 */
const validateBody = (validatorFn) => {
  return (req, res, next) => {
    const errors = validatorFn(req.body || {});
    if (errors.length > 0) {
      const error = new Error(errors.join(' '));
      error.statusCode = 400;
      return next(error);
    }
    next();
  };
};

module.exports = {
  validateBody,
};
