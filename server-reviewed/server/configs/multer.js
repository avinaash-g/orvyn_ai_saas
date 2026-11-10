import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const uploadDir = path.join(__dirname, '../uploads');
 
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
     
    const cleanName = file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
    cb(null, `${Date.now()}-${cleanName}`);
  }
});

 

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

// Kept for any code path that genuinely needs an unrestricted instance 
export const upload = multer({ storage, limits: { fileSize: 8 * 1024 * 1024 } });
