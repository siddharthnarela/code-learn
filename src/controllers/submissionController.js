const Submission = require('../models/Submission');
const Topic = require('../models/Topic');
const storage = require('../services/storage');
const { asyncHandler } = require('../middleware/errorHandler');

const LINK_TYPES = ['github_link', 'other_link'];

// POST /api/submissions
// multipart/form-data: fields { topicId, type, value? } + optional file "file" (PDF)
const createSubmission = asyncHandler(async (req, res) => {
  const { topicId, type } = req.body;

  if (!topicId || !type) {
    return res.status(422).json({ error: 'topicId and type are required.' });
  }
  if (!['github_link', 'other_link', 'pdf'].includes(type)) {
    return res.status(422).json({ error: 'Invalid submission type.' });
  }

  const topic = await Topic.findById(topicId).lean();
  if (!topic) return res.status(404).json({ error: 'Topic not found.' });
  if (!topic.assignment) {
    return res.status(400).json({ error: 'This topic has no assignment.' });
  }
  if (!topic.assignment.acceptedTypes.includes(type)) {
    return res.status(400).json({
      error: `This assignment accepts: ${topic.assignment.acceptedTypes.join(', ')}.`,
    });
  }

  let value;
  if (type === 'pdf') {
    if (!req.file) return res.status(422).json({ error: 'A PDF file is required.' });
    value = storage.keyFor(req.file);
  } else {
    value = (req.body.value || '').trim();
    if (!/^https?:\/\/.+/i.test(value)) {
      return res.status(422).json({ error: 'A valid http(s) URL is required.' });
    }
    if (type === 'github_link' && !/github\.com/i.test(value)) {
      return res.status(422).json({ error: 'GitHub submissions must be a github.com URL.' });
    }
  }

  const submission = await Submission.create({
    userId: req.auth.userId,
    topicId,
    type,
    value,
  });

  res.status(201).json(shapeSubmission(submission.toObject()));
});

// GET /api/submissions/me
const mySubmissions = asyncHandler(async (req, res) => {
  const subs = await Submission.find({ userId: req.auth.userId })
    .sort({ createdAt: -1 })
    .populate('topicId', 'title')
    .lean();
  res.json(subs.map(shapeSubmission));
});

// Adds a resolvable URL for PDF submissions.
function shapeSubmission(s) {
  const out = { ...s };
  if (s.type === 'pdf') out.fileUrl = storage.publicUrl(s.value);
  return out;
}

module.exports = { createSubmission, mySubmissions, shapeSubmission };
