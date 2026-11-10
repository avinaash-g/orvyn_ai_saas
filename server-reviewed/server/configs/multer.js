import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads');

// Auto-create directory if it doesn't exist
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    // Sanitize filename to avoid whitespace/special character issues
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${cleanName}`);
  }
});

/**
 * Previously a single `upload` instance was used for every route (images
 * AND resumes) with no fileSize limit and no mimetype check at all — any
 * authenticated user could upload an arbitrarily large file of any type
 * (executables, archives, etc.) to disk. That's a disk-exhaustion / DoS
 * vector and a stored-file risk on a "production grade" server.
 *
 * Two purpose-specific instances now enforce both a size ceiling and an
 * allowed mimetype list at the multer layer, before the file ever touches
 * disk in full.
 */

const IMAGE_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const PDF_MIME_TYPES = new Set(['application/pdf']);

const makeFileFilter = (allowedMimeTypes, humanLabel) => (req, file, cb) => {
  if (!allowedMimeTypes.has(file.mimetype)) {
    return cb(new Error(`Invalid file type. Only ${humanLabel} files are accepted.`));
  }
  cb(null, true);
};

export const uploadImage = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 }, // 8MB
  fileFilter: makeFileFilter(IMAGE_MIME_TYPES, 'PNG, JPEG, or WEBP image')
});

export const uploadResume = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB — matches the manual check aiController used to do late; now enforced up front
  fileFilter: makeFileFilter(PDF_MIME_TYPES, 'PDF')
});

// Kept for any code path that genuinely needs an unrestricted instance —
// intentionally NOT exported as the default choice for new routes.
export const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });
