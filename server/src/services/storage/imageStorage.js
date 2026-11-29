// Image storage. Photos are saved as FILES and MongoDB keeps only a reference
// (key, url, size), never the image bytes themselves.
//
// This is the local-disk version, used while developing. Free hosting such as
// Render wipes local files on every deploy, so before deployment this ONE file
// will be swapped for cloud storage (for example Cloudinary or S3). Nothing else
// needs to change, because everything goes through save() and read().

import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { EXTENSIONS } from "./imageType.js";

const KEY_PATTERN = /^[a-f0-9-]{36}\.(jpg|png|webp)$/;

export const getUploadDir = () => path.resolve(process.env.UPLOAD_DIR || "uploads");

export async function saveImage(buffer, mimeType) {
  const extension = EXTENSIONS[mimeType];
  if (!extension) throw Object.assign(new Error("Unsupported image type"), { status: 400 });

  // The file name is generated here. The name the user gave is never used,
  // so it cannot point outside the upload folder.
  const key = `${randomUUID()}.${extension}`;
  const dir = getUploadDir();
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, key), buffer);
  return { key, url: `/uploads/${key}`, mimeType, size: buffer.length };
}

export async function readImage(key) {
  if (!KEY_PATTERN.test(key)) throw Object.assign(new Error("Invalid image key"), { status: 400 });
  return readFile(path.join(getUploadDir(), key));
}
