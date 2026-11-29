import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { detectImageType } from "../src/services/storage/imageType.js";
import { saveImage, readImage } from "../src/services/storage/imageStorage.js";

const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(20)]);
const png = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(20)]);
const webp = Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP"), Buffer.alloc(8)]);

let dir;
before(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), "namma-uploads-"));
  process.env.UPLOAD_DIR = dir;
});
after(async () => {
  delete process.env.UPLOAD_DIR;
  await rm(dir, { recursive: true, force: true });
});

test("JPEG, PNG and WebP are recognised from their bytes", () => {
  assert.equal(detectImageType(jpeg), "image/jpeg");
  assert.equal(detectImageType(png), "image/png");
  assert.equal(detectImageType(webp), "image/webp");
});

test("other files are rejected even if they are renamed to .jpg", () => {
  assert.equal(detectImageType(Buffer.from("<html><script>alert(1)</script></html>")), null);
  assert.equal(detectImageType(Buffer.from("MZ" + "x".repeat(40))), null);
  assert.equal(detectImageType(Buffer.alloc(3)), null);
  assert.equal(detectImageType(undefined), null);
});

test("a saved image can be read back unchanged", async () => {
  const saved = await saveImage(png, "image/png");
  assert.match(saved.key, /^[a-f0-9-]{36}\.png$/);
  assert.equal(saved.url, `/uploads/${saved.key}`);
  assert.equal(saved.size, png.length);
  assert.deepEqual(await readImage(saved.key), png);
});

test("two uploads never share a file name", async () => {
  const a = await saveImage(jpeg, "image/jpeg");
  const b = await saveImage(jpeg, "image/jpeg");
  assert.notEqual(a.key, b.key);
  assert.ok((await readdir(dir)).length >= 2);
});

test("keys that try to escape the upload folder are refused", async () => {
  await assert.rejects(() => readImage("../../.env"), /Invalid image key/);
  await assert.rejects(() => readImage("..\\secret.png"), /Invalid image key/);
});

test("an unsupported type is refused", async () => {
  await assert.rejects(() => saveImage(jpeg, "application/pdf"), /Unsupported/);
});
