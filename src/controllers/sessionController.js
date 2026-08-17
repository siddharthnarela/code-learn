const LiveSession = require('../models/LiveSession');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/sessions/upcoming — sessions scheduled from now onward
const upcomingSessions = asyncHandler(async (req, res) => {
  const now = new Date();
  const sessions = await LiveSession.find({ scheduledAt: { $gte: now } })
    .sort({ scheduledAt: 1 })
    .populate('trackId', 'title icon')
    .lean();
  res.json(sessions);
});

module.exports = { upcomingSessions };
