const express = require('express');
const { body } = require('express-validator');
const { validate } = require('../middleware/validate');
const { signup, login, adminLogin } = require('../controllers/authController');

const router = express.Router();

router.post(
  '/auth/signup',
  [
    body('name').trim().notEmpty().withMessage('Name is required.'),
    body('email').isEmail().withMessage('A valid email is required.'),
    body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters.'),
  ],
  validate,
  signup
);

router.post(
  '/auth/login',
  [
    body('email').isEmail().withMessage('A valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  login
);

router.post(
  '/admin/login',
  [
    body('email').isEmail().withMessage('A valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validate,
  adminLogin
);

module.exports = router;
