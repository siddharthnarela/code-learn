const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const multer = require('multer');

/**
 * Storage service — the ONLY place that knows where/how files physically live.
 *
 * Route logic should depend only on this module's public interface:
 *   - uploadSingle(field)   -> multer middleware producing req.file
 *   - keyFor(file)          -> the stable string stored in Submission.value
 *   - publicUrl(key)        -> a URL the client can open
 *   - absolutePath(key)     -> a local FS path (used to stream the file back)
 *
 * To move to S3/Cloudinary later, reimplement this file (swap multer's engine
 * and the url/path helpers). No route or controller needs to change.
 */

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const diskEngine = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.pdf';
    const unique = crypto.randomBytes(8).toString('hex');
    cb(null, `${Date.now()}-${unique}${ext}`);
  },
});

function pdfOnly(req, file, cb) {
  if (file.mimetype === 'application/pdf') return cb(null, true);
  const err = new Error('Only PDF files are accepted.');
  err.status = 400;
  return cb(err);
}

const upload = multer({
  storage: diskEngine,
  fileFilter: pdfOnly,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

module.exports = {
  uploadSingle: (field) => upload.single(field),

  // The value we persist. For disk storage this is just the filename ("key").
  keyFor: (file) => file.filename,

  // Client-facing URL. Served statically from /uploads by index.js.
  publicUrl: (key) => `/uploads/${key}`,

  // Local absolute path for streaming/deletion.
  absolutePath: (key) => path.join(UPLOAD_DIR, key),

  UPLOAD_DIR,
};
