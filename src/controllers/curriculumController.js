const Track = require('../models/Track');
const Stage = require('../models/Stage');
const Topic = require('../models/Topic');
const { asyncHandler } = require('../middleware/errorHandler');

// GET /api/tracks — list all tracks with stage + topic counts
const listTracks = asyncHandler(async (req, res) => {
  const tracks = await Track.find().sort({ order: 1 }).lean();

  const stages = await Stage.find().select('trackId').lean();
  const stageIdsByTrack = {};
  const stageCountByTrack = {};
  stages.forEach((s) => {
    const t = s.trackId.toString();
    stageCountByTrack[t] = (stageCountByTrack[t] || 0) + 1;
    (stageIdsByTrack[t] = stageIdsByTrack[t] || []).push(s._id);
  });

  // Count topics per track (via that track's stages)
  const allStages = await Stage.find().select('_id trackId').lean();
  const trackByStage = {};
  allStages.forEach((s) => { trackByStage[s._id.toString()] = s.trackId.toString(); });
  const topics = await Topic.find().select('stageId').lean();
  const topicCountByTrack = {};
  topics.forEach((t) => {
    const trackId = trackByStage[t.stageId.toString()];
    if (trackId) topicCountByTrack[trackId] = (topicCountByTrack[trackId] || 0) + 1;
  });

  const enriched = tracks.map((t) => ({
    ...t,
    stageCount: stageCountByTrack[t._id.toString()] || 0,
    topicCount: topicCountByTrack[t._id.toString()] || 0,
  }));

  res.json(enriched);
});

// GET /api/tracks/:id — track detail with its stages (each with topic counts)
const getTrack = asyncHandler(async (req, res) => {
  const track = await Track.findById(req.params.id).lean();
  if (!track) return res.status(404).json({ error: 'Track not found.' });

  const stages = await Stage.find({ trackId: track._id }).sort({ order: 1 }).lean();
  const stageIds = stages.map((s) => s._id);
  const topics = await Topic.find({ stageId: { $in: stageIds } }).select('stageId').lean();
  const countByStage = {};
  topics.forEach((t) => {
    const s = t.stageId.toString();
    countByStage[s] = (countByStage[s] || 0) + 1;
  });

  res.json({
    ...track,
    stages: stages.map((s) => ({ ...s, topicCount: countByStage[s._id.toString()] || 0 })),
  });
});

// GET /api/stages/:id — stage detail with its topics (lightweight list)
const getStage = asyncHandler(async (req, res) => {
  const stage = await Stage.findById(req.params.id).lean();
  if (!stage) return res.status(404).json({ error: 'Stage not found.' });

  const topics = await Topic.find({ stageId: stage._id })
    .sort({ order: 1 })
    .select('title description order assignment liveSessionLink')
    .lean();

  res.json({
    ...stage,
    topics: topics.map((t) => ({
      _id: t._id,
      title: t.title,
      description: t.description,
      order: t.order,
      hasAssignment: !!t.assignment,
      hasLiveSession: !!t.liveSessionLink,
    })),
  });
});

// GET /api/topics/:id — full topic detail
const getTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findById(req.params.id).lean();
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });
  res.json(topic);
});

module.exports = { listTracks, getTrack, getStage, getTopic };
