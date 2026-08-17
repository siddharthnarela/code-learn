const { validationResult } = require('express-validator');

// Runs after express-validator checks; returns 422 with the first errors.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  return res.status(422).json({
    error: 'Validation failed.',
    details: result.array().map((e) => ({ field: e.path, message: e.msg })),
  });
}

module.exports = { validate };
