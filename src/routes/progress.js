const express = require('express');
const { authenticate, requireStudent } = require('../middleware/auth');
const {
  markComplete,
  markIncomplete,
  myProgress,
  progressSummary,
  leaderboard,
} = require('../controllers/progressController');

// Mounted at /api/progress — the student guard is scoped to this prefix only.
const router = express.Router();

router.use(authenticate, requireStudent);

router.get('/me', myProgress);
router.get('/summary', progressSummary);
router.get('/leaderboard', leaderboard);
router.post('/complete/:topicId', markComplete);
router.post('/incomplete/:topicId', markIncomplete);

module.exports = router;
