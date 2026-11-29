// Works out what an uploaded file REALLY is by reading its first bytes.
// The browser-supplied type ("image/jpeg") is only a claim and can be faked, so
// we never trust it. Only JPEG, PNG and WebP are accepted.

export function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;

  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (pngSignature.every((byte, i) => buffer[i] === byte)) return "image/png";

  // WebP files start with "RIFF" <4 size bytes> "WEBP".
  if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") return "image/webp";

  return null;
}

export const EXTENSIONS = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
