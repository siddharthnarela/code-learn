const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler } = require('../middleware/errorHandler');

const TOKEN_TTL = '30d';

function signStudentToken(user) {
  return jwt.sign(
    { userId: user._id.toString(), role: 'student' },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_TTL }
  );
}

function signAdminToken() {
  return jwt.sign({ role: 'admin' }, process.env.JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
}

// POST /api/auth/signup
const signup = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    return res.status(409).json({ error: 'That email is already registered.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({ name, email, passwordHash });

  return res.status(201).json({ token: signStudentToken(user), user });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) return res.status(401).json({ error: 'Invalid email or password.' });

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) return res.status(401).json({ error: 'Invalid email or password.' });

  return res.json({ token: signStudentToken(user), user });
});

// POST /api/admin/login — checks against env vars, never the DB.
const adminLogin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminHash = process.env.ADMIN_PASSWORD_HASH;

  if (!adminEmail || !adminHash) {
    return res.status(500).json({ error: 'Admin account is not configured on the server.' });
  }

  const emailOk = email && email.toLowerCase() === adminEmail.toLowerCase();
  const passwordOk = password ? await bcrypt.compare(password, adminHash) : false;

  if (!emailOk || !passwordOk) {
    return res.status(401).json({ error: 'Invalid admin credentials.' });
  }

  return res.json({ token: signAdminToken(), admin: { email: adminEmail, role: 'admin' } });
});

module.exports = { signup, login, adminLogin };
