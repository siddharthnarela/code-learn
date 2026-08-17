const express = require('express');
const { body } = require('express-validator');
const { authenticate, requireAdmin } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const c = require('../controllers/adminController');

const router = express.Router();

// Every /api/admin/* route below requires a valid admin JWT.
router.use(authenticate, requireAdmin);

/* Dashboard */
router.get('/stats', c.stats);

/* Tracks */
router.post(
  '/tracks',
  [body('title').trim().notEmpty().withMessage('Title is required.')],
  validate,
  c.createTrack
);
router.put('/tracks/:id', c.updateTrack);
router.delete('/tracks/:id', c.deleteTrack);

/* Stages */
router.post(
  '/stages',
  [
    body('trackId').notEmpty().withMessage('trackId is required.'),
    body('title').trim().notEmpty().withMessage('Title is required.'),
  ],
  validate,
  c.createStage
);
router.put('/stages/:id', c.updateStage);
router.delete('/stages/:id', c.deleteStage);

/* Topics */
router.post(
  '/topics',
  [
    body('stageId').notEmpty().withMessage('stageId is required.'),
    body('title').trim().notEmpty().withMessage('Title is required.'),
  ],
  validate,
  c.createTopic
);
router.put('/topics/:id', c.updateTopic);
router.delete('/topics/:id', c.deleteTopic);

/* Submissions */
router.get('/submissions', c.listSubmissions);
router.put('/submissions/:id', c.reviewSubmission);

/* Sessions */
router.get('/sessions', c.listAllSessions);
router.post(
  '/sessions',
  [
    body('title').trim().notEmpty().withMessage('Title is required.'),
    body('meetLink').trim().notEmpty().withMessage('meetLink is required.'),
    body('scheduledAt').notEmpty().withMessage('scheduledAt is required.'),
  ],
  validate,
  c.createSession
);
router.put('/sessions/:id', c.updateSession);
router.delete('/sessions/:id', c.deleteSession);

/* Students */
router.get('/students', c.listStudents);

module.exports = router;
