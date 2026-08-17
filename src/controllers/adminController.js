const Track = require('../models/Track');
const Stage = require('../models/Stage');
const Topic = require('../models/Topic');
const Submission = require('../models/Submission');
const LiveSession = require('../models/LiveSession');
const User = require('../models/User');
const { shapeSubmission } = require('./submissionController');
const { asyncHandler } = require('../middleware/errorHandler');

/* ------------------------------- Tracks -------------------------------- */
const createTrack = asyncHandler(async (req, res) => {
  const { title, description, order, icon } = req.body;
  const track = await Track.create({ title, description, order, icon });
  res.status(201).json(track);
});

const updateTrack = asyncHandler(async (req, res) => {
  const track = await Track.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!track) return res.status(404).json({ error: 'Track not found.' });
  res.json(track);
});

const deleteTrack = asyncHandler(async (req, res) => {
  const track = await Track.findByIdAndDelete(req.params.id);
  if (!track) return res.status(404).json({ error: 'Track not found.' });
  // Cascade: remove stages + topics under this track.
  const stages = await Stage.find({ trackId: track._id }).select('_id');
  const stageIds = stages.map((s) => s._id);
  await Topic.deleteMany({ stageId: { $in: stageIds } });
  await Stage.deleteMany({ trackId: track._id });
  res.json({ deleted: true, id: track._id });
});

/* ------------------------------- Stages -------------------------------- */
const createStage = asyncHandler(async (req, res) => {
  const { trackId, title, description, order } = req.body;
  const track = await Track.findById(trackId).select('_id').lean();
  if (!track) return res.status(400).json({ error: 'trackId does not exist.' });
  const stage = await Stage.create({ trackId, title, description, order });
  res.status(201).json(stage);
});

const updateStage = asyncHandler(async (req, res) => {
  const stage = await Stage.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!stage) return res.status(404).json({ error: 'Stage not found.' });
  res.json(stage);
});

const deleteStage = asyncHandler(async (req, res) => {
  const stage = await Stage.findByIdAndDelete(req.params.id);
  if (!stage) return res.status(404).json({ error: 'Stage not found.' });
  await Topic.deleteMany({ stageId: stage._id });
  res.json({ deleted: true, id: stage._id });
});

/* ------------------------------- Topics -------------------------------- */
const createTopic = asyncHandler(async (req, res) => {
  const { stageId } = req.body;
  const stage = await Stage.findById(stageId).select('_id').lean();
  if (!stage) return res.status(400).json({ error: 'stageId does not exist.' });
  const topic = await Topic.create(req.body);
  res.status(201).json(topic);
});

const updateTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });
  res.json(topic);
});

const deleteTopic = asyncHandler(async (req, res) => {
  const topic = await Topic.findByIdAndDelete(req.params.id);
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });
  res.json({ deleted: true, id: topic._id });
});

/* ---------------------------- Submissions ------------------------------ */
// GET /api/admin/submissions?status=&topicId=
const listSubmissions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;
  if (req.query.topicId) filter.topicId = req.query.topicId;

  const subs = await Submission.find(filter)
    .sort({ createdAt: -1 })
    .populate('userId', 'name email')
    .populate('topicId', 'title')
    .lean();
  res.json(subs.map(shapeSubmission));
});

// PUT /api/admin/submissions/:id — add feedback/grade, mark reviewed
const reviewSubmission = asyncHandler(async (req, res) => {
  const { feedback, grade, status } = req.body;
  const update = {};
  if (feedback !== undefined) update.feedback = feedback;
  if (grade !== undefined) update.grade = grade;
  update.status = status || 'reviewed';

  const sub = await Submission.findByIdAndUpdate(req.params.id, update, { new: true })
    .populate('userId', 'name email')
    .populate('topicId', 'title');
  if (!sub) return res.status(404).json({ error: 'Submission not found.' });
  res.json(shapeSubmission(sub.toObject()));
});

/* ------------------------------ Sessions ------------------------------- */
const createSession = asyncHandler(async (req, res) => {
  const { title, description, meetLink, scheduledAt, trackId } = req.body;
  const session = await LiveSession.create({
    title,
    description,
    meetLink,
    scheduledAt,
    trackId: trackId || null,
  });
  res.status(201).json(session);
});

const updateSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!session) return res.status(404).json({ error: 'Session not found.' });
  res.json(session);
});

const deleteSession = asyncHandler(async (req, res) => {
  const session = await LiveSession.findByIdAndDelete(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found.' });
  res.json({ deleted: true, id: session._id });
});

// GET /api/admin/sessions — all sessions (admin view, incl. past)
const listAllSessions = asyncHandler(async (req, res) => {
  const sessions = await LiveSession.find()
    .sort({ scheduledAt: -1 })
    .populate('trackId', 'title')
    .lean();
  res.json(sessions);
});

/* ------------------------------ Students ------------------------------- */
// GET /api/admin/students — list students + progress + submission counts
const listStudents = asyncHandler(async (req, res) => {
  const totalTopics = await Topic.countDocuments();
  const students = await User.find().sort({ createdAt: -1 }).lean();

  const subCounts = await Submission.aggregate([
    { $group: { _id: '$userId', total: { $sum: 1 } } },
  ]);
  const countByUser = {};
  subCounts.forEach((c) => { countByUser[c._id.toString()] = c.total; });

  const shaped = students.map((s) => {
    const completed = (s.completedTopics || []).length;
    return {
      _id: s._id,
      name: s.name,
      email: s.email,
      createdAt: s.createdAt,
      completedCount: completed,
      totalTopics,
      progressPct: totalTopics ? Math.round((completed / totalTopics) * 100) : 0,
      submissionCount: countByUser[s._id.toString()] || 0,
    };
  });
  res.json(shaped);
});

// GET /api/admin/stats — dashboard summary
const stats = asyncHandler(async (req, res) => {
  const [students, pendingReviews, upcoming, tracks, topics] = await Promise.all([
    User.countDocuments(),
    Submission.countDocuments({ status: 'pending' }),
    LiveSession.countDocuments({ scheduledAt: { $gte: new Date() } }),
    Track.countDocuments(),
    Topic.countDocuments(),
  ]);
  res.json({ students, pendingReviews, upcomingSessions: upcoming, tracks, topics });
});

module.exports = {
  createTrack, updateTrack, deleteTrack,
  createStage, updateStage, deleteStage,
  createTopic, updateTopic, deleteTopic,
  listSubmissions, reviewSubmission,
  createSession, updateSession, deleteSession, listAllSessions,
  listStudents, stats,
};
