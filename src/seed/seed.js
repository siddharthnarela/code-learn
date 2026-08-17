/**
 * Seed the database with the full bootcamp curriculum.
 *
 *   npm run seed
 *
 * Reads every data/track-*.json file (each a full Track → Stage → Topic tree),
 * wipes the existing curriculum + live sessions, and inserts fresh documents.
 * Student and Submission collections are left untouched.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const { connectDB } = require('../config/db');
const Track = require('../models/Track');
const Stage = require('../models/Stage');
const Topic = require('../models/Topic');
const LiveSession = require('../models/LiveSession');

const DATA_DIR = path.join(__dirname, 'data');

function loadTrackFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    throw new Error(`Seed data directory not found: ${DATA_DIR}`);
  }
  const files = fs
    .readdirSync(DATA_DIR)
    .filter((f) => /^track-.*\.json$/.test(f))
    .sort();
  if (files.length === 0) {
    throw new Error(`No track-*.json files found in ${DATA_DIR}`);
  }
  return files.map((f) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(DATA_DIR, f), 'utf8'));
    } catch (err) {
      throw new Error(`Failed to parse ${f}: ${err.message}`);
    }
  });
}

// Future-dated live sessions, referenced to a couple of tracks by title.
function buildSessions(tracksByTitle) {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const at = (days, hour) => {
    const d = new Date(now + days * day);
    d.setHours(hour, 0, 0, 0);
    return d;
  };
  const link = (code) => `https://meet.google.com/${code}`;

  return [
    {
      title: 'Live: Python OOP Deep Dive',
      description: 'Walkthrough of classes, inheritance, and a live refactor of a CLI tool.',
      meetLink: link('abc-defg-hij'),
      scheduledAt: at(1, 18),
      track: 'Programming Foundations & Python',
    },
    {
      title: 'Live: React Hooks Workshop',
      description: 'Building custom hooks and debugging useEffect pitfalls together.',
      meetLink: link('klm-nopq-rst'),
      scheduledAt: at(3, 19),
      track: 'Frontend Development',
    },
    {
      title: 'Live: Building a REST API with Express',
      description: 'From routing to middleware to error handling — end to end.',
      meetLink: link('uvw-xyz1-234'),
      scheduledAt: at(5, 18),
      track: 'Backend Development',
    },
    {
      title: 'Live: Intro to RAG Systems',
      description: 'Embeddings, vector search, and a minimal RAG pipeline demo.',
      meetLink: link('567-89ab-cde'),
      scheduledAt: at(7, 20),
      track: 'Agentic AI & LLMs',
    },
    {
      title: 'Office Hours: Ask Me Anything',
      description: 'Open Q&A across all tracks. Bring your blockers.',
      meetLink: link('fgh-ijkl-mno'),
      scheduledAt: at(2, 21),
      track: null,
    },
  ].map((s) => ({
    title: s.title,
    description: s.description,
    meetLink: s.meetLink,
    scheduledAt: s.scheduledAt,
    trackId: s.track ? tracksByTitle[s.track] || null : null,
  }));
}

async function run() {
  await connectDB(process.env.MONGODB_URI);

  const trackData = loadTrackFiles();
  console.log(`[seed] loaded ${trackData.length} track file(s)`);

  console.log('[seed] clearing existing curriculum + sessions...');
  await Promise.all([
    Track.deleteMany({}),
    Stage.deleteMany({}),
    Topic.deleteMany({}),
    LiveSession.deleteMany({}),
  ]);

  let stageTotal = 0;
  let topicTotal = 0;
  const tracksByTitle = {};

  for (let ti = 0; ti < trackData.length; ti += 1) {
    const t = trackData[ti];
    const track = await Track.create({
      title: t.title,
      description: t.description || '',
      order: t.order != null ? t.order : ti + 1,
      icon: t.icon || 'school',
    });
    tracksByTitle[track.title] = track._id;

    const stages = t.stages || [];
    for (let si = 0; si < stages.length; si += 1) {
      const s = stages[si];
      const stage = await Stage.create({
        trackId: track._id,
        title: s.title,
        description: s.description || '',
        order: s.order != null ? s.order : si + 1,
      });
      stageTotal += 1;

      const topics = s.topics || [];
      const docs = topics.map((tp, idx) => ({
        stageId: stage._id,
        title: tp.title,
        description: tp.description || '',
        content: tp.content || '',
        resources: Array.isArray(tp.resources) ? tp.resources : [],
        liveSessionLink: tp.liveSessionLink || '',
        assignment: tp.assignment || null,
        order: tp.order != null ? tp.order : idx + 1,
      }));
      if (docs.length) {
        await Topic.insertMany(docs);
        topicTotal += docs.length;
      }
    }
    console.log(`[seed] ✓ ${track.title} (${stages.length} stages)`);
  }

  const sessions = buildSessions(tracksByTitle);
  await LiveSession.insertMany(sessions);

  console.log('\n[seed] done:');
  console.log(`  tracks:   ${trackData.length}`);
  console.log(`  stages:   ${stageTotal}`);
  console.log(`  topics:   ${topicTotal}`);
  console.log(`  sessions: ${sessions.length}`);

  await mongoose.disconnect();
  process.exit(0);
}

run().catch((err) => {
  console.error('[seed] failed:', err);
  process.exit(1);
});
