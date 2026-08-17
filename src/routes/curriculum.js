const express = require('express');
const {
  listTracks,
  getTrack,
  getStage,
  getTopic,
} = require('../controllers/curriculumController');

const router = express.Router();

// Public, read-only curriculum browsing.
router.get('/tracks', listTracks);
router.get('/tracks/:id', getTrack);
router.get('/stages/:id', getStage);
router.get('/topics/:id', getTopic);

module.exports = router;
