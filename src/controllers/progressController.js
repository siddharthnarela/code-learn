const User = require('../models/User');
const Topic = require('../models/Topic');
const Stage = require('../models/Stage');
const Track = require('../models/Track');
const { asyncHandler } = require('../middleware/errorHandler');

// POST /api/progress/complete/:topicId — toggle-safe mark complete
const markComplete = asyncHandler(async (req, res) => {
  const { topicId } = req.params;

  const topic = await Topic.findById(topicId).select('_id').lean();
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });

  // $addToSet is idempotent — marking twice is harmless.
  const user = await User.findByIdAndUpdate(
    req.auth.userId,
    { $addToSet: { completedTopics: topic._id } },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: 'User not found.' });

  res.json({ completedTopics: user.completedTopics });
});

// POST /api/progress/incomplete/:topicId — undo (unmark)
const markIncomplete = asyncHandler(async (req, res) => {
  const { topicId } = req.params;
  const user = await User.findByIdAndUpdate(
    req.auth.userId,
    { $pull: { completedTopics: topicId } },
    { new: true }
  );
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ completedTopics: user.completedTopics });
});

// GET /api/progress/me — completed topic ids for the current user
const myProgress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select('completedTopics').lean();
  if (!user) return res.status(404).json({ error: 'User not found.' });
  res.json({ completedTopics: user.completedTopics || [] });
});

// GET /api/progress/summary — per-track completion for the current user + overall
const progressSummary = asyncHandler(async (req, res) => {
  const user = await User.findById(req.auth.userId).select('completedTopics').lean();
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const completed = new Set((user.completedTopics || []).map((id) => id.toString()));

  const [tracks, stages, topics] = await Promise.all([
    Track.find().sort({ order: 1 }).select('title icon order').lean(),
    Stage.find().select('trackId').lean(),
    Topic.find().select('stageId').lean(),
  ]);

  const trackByStage = {};
  stages.forEach((s) => { trackByStage[s._id.toString()] = s.trackId.toString(); });

  const totalByTrack = {};
  const doneByTrack = {};
  topics.forEach((t) => {
    const trackId = trackByStage[t.stageId.toString()];
    if (!trackId) return;
    totalByTrack[trackId] = (totalByTrack[trackId] || 0) + 1;
    if (completed.has(t._id.toString())) {
      doneByTrack[trackId] = (doneByTrack[trackId] || 0) + 1;
    }
  });

  const perTrack = tracks.map((t) => {
    const id = t._id.toString();
    const total = totalByTrack[id] || 0;
    const done = doneByTrack[id] || 0;
    return {
      trackId: id,
      title: t.title,
      icon: t.icon,
      total,
      completed: done,
      pct: total ? Math.round((done / total) * 100) : 0,
    };
  });

  const overallTotal = topics.length;
  const overallDone = completed.size;

  res.json({
    overall: {
      total: overallTotal,
      completed: overallDone,
      pct: overallTotal ? Math.round((overallDone / overallTotal) * 100) : 0,
    },
    tracks: perTrack,
  });
});

module.exports = { markComplete, markIncomplete, myProgress, progressSummary };
