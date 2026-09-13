const path = require('path');
const fs = require('fs');
const express = require('express');
const multer = require('multer');

module.exports = function uploadRouter() {
  const router = express.Router();
  const uploadDir = path.join(__dirname, '..', 'uploads');
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      const safeBase = Date.now() + '-' + Math.random().toString(36).slice(2, 8);
      cb(null, `${safeBase}${ext}`);
    },
  });

  const allowedExt = new Set(['.mp3', '.wav']);
  const allowedMime = new Set(['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/wave']);

  const upload = multer({
    storage,
    limits: { fileSize: 30 * 1024 * 1024 }, // 30MB
    fileFilter: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase();
      if (!allowedExt.has(ext) || !allowedMime.has(file.mimetype)) {
        return cb(new Error('Only .mp3 and .wav files are allowed'));
      }
      cb(null, true);
    },
  });

  router.post('/', upload.single('file'), (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    res.json({
      url: `/uploads/${req.file.filename}`,
      title: path.parse(req.file.originalname).name,
    });
  });

  router.use((err, req, res, next) => {
    res.status(400).json({ error: err.message || 'Upload failed' });
  });

  return router;
};
