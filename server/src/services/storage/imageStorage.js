// Image storage. Photos are saved as FILES and MongoDB keeps only a reference
// (key, url, mimeType, size), never the image bytes themselves.
//
// Two drivers, chosen by STORAGE_DRIVER in .env:
//   local       (default) files in the uploads folder. For development only:
//               free hosts such as Render wipe local files on every deploy.
//   cloudinary  files in Cloudinary. Needs CLOUDINARY_CLOUD_NAME,
//               CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.
// Everything else in the app goes through saveImage(), so nothing else changes.

import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { EXTENSIONS } from "./imageType.js";

const KEY_PATTERN = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;
const CLOUD_FOLDER = "namma-sandbox";

const httpError = (status, message) => Object.assign(new Error(message), { status });

export const getUploadDir = () => path.resolve(process.env.UPLOAD_DIR || "uploads");

// Cloudinary wants the request signed: SHA-1 of the sorted "name=value" pairs
// joined with "&", followed directly by the API secret.
export function signUpload(params, apiSecret) {
  const text = Object.keys(params)
    .sort()
    .map((name) => `${name}=${params[name]}`)
    .join("&");
  return createHash("sha1").update(text + apiSecret).digest("hex");
}

async function saveToDisk(buffer, mimeType) {
  const extension = EXTENSIONS[mimeType];
  // The file name is generated here. The name the user gave is never used,
  // so it cannot point outside the upload folder.
  const key = `${randomUUID()}.${extension}`;
  const dir = getUploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, key), buffer);
  return { key, url: `/uploads/${key}`, mimeType, size: buffer.length };
}

export async function saveToCloudinary(
  buffer,
  mimeType,
  { env = process.env, fetchFn = fetch, now = () => Math.floor(Date.now() / 1000) } = {},
) {
  const { CLOUDINARY_CLOUD_NAME: cloud, CLOUDINARY_API_KEY: apiKey, CLOUDINARY_API_SECRET: apiSecret } = env;
  if (!cloud || !apiKey || !apiSecret) {
    throw httpError(500, "Photo storage is not configured on the server");
  }

  // The public id is generated here, never taken from the user's file name.
  const publicId = randomUUID();
  const timestamp = String(now());
  const signedParams = { folder: CLOUD_FOLDER, public_id: publicId, timestamp };

  const form = new FormData();
  form.append("file", new Blob([buffer], { type: mimeType }));
  form.append("api_key", apiKey);
  form.append("signature", signUpload(signedParams, apiSecret));
  for (const [name, value] of Object.entries(signedParams)) form.append(name, value);

  let response;
  try {
    response = await fetchFn(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, { method: "POST", body: form });
  } catch {
    throw httpError(502, "Could not reach the photo storage service");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body?.secure_url) {
    console.error("Cloudinary upload failed:", response.status, body?.error?.message);
    throw httpError(502, "The photo storage service rejected the upload");
  }
  return { key: body.public_id, url: body.secure_url, mimeType, size: buffer.length };
}

export async function saveImage(buffer, mimeType) {
  if (!EXTENSIONS[mimeType]) throw httpError(400, "Unsupported image type");
  return process.env.STORAGE_DRIVER === "cloudinary"
    ? saveToCloudinary(buffer, mimeType)
    : saveToDisk(buffer, mimeType);
}

// Local driver only. Cloud photos are served straight from their own URL.
export async function readImage(key) {
  if (!KEY_PATTERN.test(key)) throw httpError(400, "Invalid image key");
  return readFile(path.join(getUploadDir(), key));
}