const express = require('express');
const { authenticate, requireStudent } = require('../middleware/auth');
const storage = require('../services/storage');
const {
  createSubmission,
  mySubmissions,
} = require('../controllers/submissionController');

// Mounted at /api/submissions — the student guard is scoped to this prefix only.
const router = express.Router();

router.use(authenticate, requireStudent);

// storage.uploadSingle handles the optional PDF; link submissions omit the file.
router.post('/', storage.uploadSingle('file'), createSubmission);
router.get('/me', mySubmissions);

module.exports = router;
