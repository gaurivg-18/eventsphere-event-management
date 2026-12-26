import crypto from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Upload limits and allowed image types for organizer event covers.
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

export const ALLOWED_IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// The backend root is resolved from this file, so the upload folder is the same
// no matter which folder the server or a script starts from.
const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const uploadsRoot = path.join(backendRoot, 'uploads');
export const eventUploadsDir = path.join(uploadsRoot, 'events');
export const EVENT_UPLOAD_URL_PREFIX = '/uploads/events/';

const FORMATS = {
  jpeg: { mime: 'image/jpeg', extension: '.jpg' },
  png: { mime: 'image/png', extension: '.png' },
  webp: { mime: 'image/webp', extension: '.webp' },
};

// Names made by saveEventImage(): 32 hex characters plus an extension that comes
// from the detected format. Safe deletion accepts only this shape.
const GENERATED_FILENAME_PATTERN = /^[a-f0-9]{32}\.(jpg|png|webp)$/;

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Basic structure checks only. These do not decode pixels and do not scan for
// malware. They confirm the main markers of a simple, well-formed file.
function isPng(buffer) {
  if (buffer.length < 33) return false;
  if (!buffer.subarray(0, 8).equals(PNG_SIGNATURE)) return false;

  // The first chunk must be IHDR with length 13 and a non-zero width and height.
  if (buffer.readUInt32BE(8) !== 13) return false;
  if (buffer.subarray(12, 16).toString('ascii') !== 'IHDR') return false;
  if (buffer.readUInt32BE(16) === 0 || buffer.readUInt32BE(20) === 0) return false;

  // A complete PNG ends with the IEND chunk type near the end of the file.
  return buffer.subarray(buffer.length - 8, buffer.length - 4).toString('ascii') === 'IEND';
}

function hasJpegFrameMarker(buffer) {
  // Look for a Start Of Frame marker (SOF0 to SOF15, except DHT, JPG and DAC).
  for (let i = 2; i < buffer.length - 3; i += 1) {
    if (buffer[i] !== 0xff) continue;
    const marker = buffer[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return true;
    }
  }
  return false;
}

function isJpeg(buffer) {
  if (buffer.length < 4) return false;
  // SOI marker plus the start of the next marker.
  if (buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) return false;
  // The file must end with the EOI marker.
  if (buffer[buffer.length - 2] !== 0xff || buffer[buffer.length - 1] !== 0xd9) return false;
  return hasJpegFrameMarker(buffer);
}

function isWebp(buffer) {
  if (buffer.length < 16) return false;
  if (buffer.subarray(0, 4).toString('ascii') !== 'RIFF') return false;
  if (buffer.subarray(8, 12).toString('ascii') !== 'WEBP') return false;

  // The RIFF size field counts the bytes after the first 8 bytes.
  if (buffer.readUInt32LE(4) + 8 !== buffer.length) return false;

  const chunk = buffer.subarray(12, 16).toString('ascii');
  return chunk === 'VP8 ' || chunk === 'VP8L' || chunk === 'VP8X';
}

// Returns the detected format key ('jpeg', 'png' or 'webp'), or null.
export function detectImageFormat(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return null;
  if (isPng(buffer)) return 'png';
  if (isJpeg(buffer)) return 'jpeg';
  if (isWebp(buffer)) return 'webp';
  return null;
}

// Reads the media type part of a Content-Type header. 'image/png; charset=x'
// becomes 'image/png'. Returns '' when the header is missing.
export function normalizeImageContentType(header) {
  if (typeof header !== 'string') return '';
  return header.split(';')[0].trim().toLowerCase();
}

// Checks the declared Content-Type, the body size, the file signature and the
// basic structure. Returns { ok: true, buffer, format } or
// { ok: false, status, error }.
export function validateImageUpload(buffer, contentTypeHeader) {
  const declared = normalizeImageContentType(contentTypeHeader);

  if (!declared) {
    return {
      ok: false,
      status: 415,
      error: `Content-Type is required and must be one of: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}.`,
    };
  }

  if (!ALLOWED_IMAGE_MIME_TYPES.includes(declared)) {
    return {
      ok: false,
      status: 415,
      error: `Content-Type must be one of: ${ALLOWED_IMAGE_MIME_TYPES.join(', ')}.`,
    };
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, status: 400, error: 'Image file is empty.' };
  }

  if (buffer.length > MAX_IMAGE_BYTES) {
    return { ok: false, status: 413, error: 'Image file must be 2 MB or smaller.' };
  }

  const detected = detectImageFormat(buffer);
  if (!detected) {
    return {
      ok: false,
      status: 400,
      error: 'Image file must be a valid JPEG, PNG or WebP image.',
    };
  }

  const format = FORMATS[detected];
  if (format.mime !== declared) {
    return {
      ok: false,
      status: 400,
      error: 'Image content does not match the declared Content-Type.',
    };
  }

  return { ok: true, buffer, format };
}

// Writes a validated image under a random server-side name. The extension comes
// from the detected format only. Returns the public URL path.
export async function saveEventImage(buffer, format) {
  await mkdir(eventUploadsDir, { recursive: true });

  const filename = `${crypto.randomBytes(16).toString('hex')}${format.extension}`;
  const fullPath = path.join(eventUploadsDir, filename);

  // 'wx' fails instead of overwriting when a file with the same name exists.
  await writeFile(fullPath, buffer, { flag: 'wx' });

  return `${EVENT_UPLOAD_URL_PREFIX}${filename}`;
}

// Removes a file that saveEventImage() made. Returns true when a file was
// removed, and false when the path is not a generated upload path or the file
// is already missing. Unexpected filesystem errors are thrown to the caller.
export async function removeUploadedImage(publicPath) {
  if (typeof publicPath !== 'string' || !publicPath.startsWith(EVENT_UPLOAD_URL_PREFIX)) {
    return false;
  }

  const filename = publicPath.slice(EVENT_UPLOAD_URL_PREFIX.length);
  if (!GENERATED_FILENAME_PATTERN.test(filename)) {
    return false;
  }

  // Resolve and confirm the target is directly inside uploads/events.
  const fullPath = path.resolve(eventUploadsDir, filename);
  if (path.relative(eventUploadsDir, fullPath) !== filename) {
    return false;
  }

  try {
    await unlink(fullPath);
    return true;
  } catch (error) {
    if (error?.code === 'ENOENT') return false;
    throw error;
  }
}
