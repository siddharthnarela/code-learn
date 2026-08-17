const express = require('express');
const { upcomingSessions } = require('../controllers/sessionController');

// Mounted at /api/sessions.
const router = express.Router();

router.get('/upcoming', upcomingSessions);

module.exports = router;
