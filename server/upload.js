'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const multer = require('multer');

const USE_BLOB = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const UPLOADS_DIR = process.env.VERCEL
  ? '/tmp/mla-uploads'
  : path.resolve(__dirname, '..', 'uploads');

if (!USE_BLOB) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_EXT_MAP = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

function hasValidImageMagicBytesFromBuffer(buf, ext) {
  if (!buf || buf.length < 12) return false;
  if (ext === '.jpg') {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }
  if (ext === '.png') {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }
  if (ext === '.webp') {
    const riff = buf.toString('ascii', 0, 4);
    const webp = buf.toString('ascii', 8, 12);
    return riff === 'RIFF' && webp === 'WEBP';
  }
  return false;
}

function hasValidImageMagicBytes(filePath, ext) {
  let fd;
  try {
    fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    if (bytesRead < 12) return false;
    return hasValidImageMagicBytesFromBuffer(buf, ext);
  } catch {
    return false;
  } finally {
    if (fd !== undefined) {
      try {
        fs.closeSync(fd);
      } catch {
        // ignore
      }
    }
  }
}

const storage = USE_BLOB
  ? multer.memoryStorage()
  : multer.diskStorage({
      destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
      filename: (_req, file, cb) => {
        const ext = ALLOWED_EXT_MAP[file.mimetype] || '.bin';
        const name = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
        cb(null, name);
      },
    });

const uploadImage = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!Object.prototype.hasOwnProperty.call(ALLOWED_EXT_MAP, file.mimetype)) {
      return cb(new Error('Format non autorisé. Utilisez JPG, PNG ou WebP uniquement.'));
    }
    cb(null, true);
  },
});

async function validateUploadedImage(file) {
  if (!file) return { ok: false, error: 'Aucun fichier reçu.' };
  const ext = ALLOWED_EXT_MAP[file.mimetype] || path.extname(file.filename || file.originalname || '').toLowerCase();
  if (!['.jpg', '.png', '.webp'].includes(ext)) {
    return { ok: false, error: 'Le fichier envoyé n’est pas une image valide (JPG, PNG ou WebP).' };
  }

  if (USE_BLOB) {
    if (!hasValidImageMagicBytesFromBuffer(file.buffer, ext)) {
      return { ok: false, error: 'Le fichier envoyé n’est pas une image valide (JPG, PNG ou WebP).' };
    }
    const { put } = require('@vercel/blob');
    const filename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    const blob = await put(`uploads/${filename}`, file.buffer, {
      access: 'public',
      contentType: file.mimetype,
    });
    return { ok: true, url: blob.url };
  }

  if (!hasValidImageMagicBytes(file.path, ext)) {
    await safeRemoveUpload(`/uploads/${file.filename}`);
    return { ok: false, error: 'Le fichier envoyé n’est pas une image valide (JPG, PNG ou WebP).' };
  }
  return { ok: true, url: `/uploads/${file.filename}` };
}

async function safeRemoveUpload(imageUrl) {
  if (typeof imageUrl !== 'string') return false;
  if (USE_BLOB && imageUrl.startsWith('https://') && imageUrl.includes('blob.vercel-storage.com')) {
    try {
      const { del } = require('@vercel/blob');
      await del(imageUrl);
      return true;
    } catch {
      return false;
    }
  }
  if (!imageUrl.startsWith('/uploads/')) return false;
  const filename = path.basename(imageUrl);
  if (!filename || filename === '.' || filename === '..' || filename.includes('/') || filename.includes('\\')) {
    return false;
  }
  const fullPath = path.resolve(UPLOADS_DIR, filename);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) return false;
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

module.exports = {
  UPLOADS_DIR,
  uploadImage,
  validateUploadedImage,
  safeRemoveUpload,
};
