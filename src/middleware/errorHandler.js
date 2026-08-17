/* eslint-disable no-unused-vars */

// Wrap async route handlers so thrown errors reach the error middleware.
function asyncHandler(fn) {
  return function wrapped(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

function notFound(req, res, next) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// Centralized error handler — must keep the 4-arg signature for Express.
function errorHandler(err, req, res, next) {
  const status = err.status || err.statusCode || 500;

  // Duplicate key (e.g. email already registered)
  if (err.code === 11000) {
    return res.status(409).json({ error: 'A record with that value already exists.' });
  }
  // Mongoose validation
  if (err.name === 'ValidationError') {
    return res.status(400).json({ error: err.message });
  }
  // Bad ObjectId in a path param
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }

  if (status >= 500) {
    console.error('[error]', err);
  }
  res.status(status).json({ error: err.message || 'Internal server error.' });
}

module.exports = { asyncHandler, notFound, errorHandler };
