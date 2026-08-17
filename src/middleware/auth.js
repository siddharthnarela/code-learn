const jwt = require('jsonwebtoken');

function getToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

/**
 * Verifies a JWT and attaches `req.auth = { userId?, role }`.
 * Does not enforce a role — use requireStudent / requireAdmin for that.
 */
function authenticate(req, res, next) {
  const token = getToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required.' });
  try {
    req.auth = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token.' });
  }
}

function requireStudent(req, res, next) {
  if (!req.auth || req.auth.role !== 'student') {
    return res.status(403).json({ error: 'Student access required.' });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.auth || req.auth.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required.' });
  }
  return next();
}

module.exports = { authenticate, requireStudent, requireAdmin };
