import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { saveToCloudinary, signUpload } from "../src/services/storage/imageStorage.js";

const ENV = { CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "key123", CLOUDINARY_API_SECRET: "topsecret" };

test("signature sorts the parameters and appends the secret", () => {
  const expected = createHash("sha1").update("folder=f&public_id=p&timestamp=99" + "topsecret").digest("hex");
  assert.equal(signUpload({ timestamp: "99", public_id: "p", folder: "f" }, "topsecret"), expected);
});

test("uploads to Cloudinary and returns a reference, not the bytes", async () => {
  let sent;
  const fetchFn = async (url, options) => {
    sent = { url, form: options.body };
    return { ok: true, status: 200, json: async () => ({ secure_url: "https://res.cloudinary.com/demo/x.png", public_id: "namma-sandbox/abc" }) };
  };
  const saved = await saveToCloudinary(Buffer.from("png-bytes"), "image/png", { env: ENV, fetchFn, now: () => 1700000000 });

  assert.equal(sent.url, "https://api.cloudinary.com/v1_1/demo/image/upload");
  assert.equal(sent.form.get("api_key"), "key123");
  assert.equal(sent.form.get("timestamp"), "1700000000");
  assert.equal(sent.form.get("folder"), "namma-sandbox");
  assert.equal(sent.form.has("api_secret"), false, "the secret must never be sent");
  assert.equal(
    sent.form.get("signature"),
    signUpload({ folder: "namma-sandbox", public_id: sent.form.get("public_id"), timestamp: "1700000000" }, "topsecret"),
  );
  assert.deepEqual(saved, { key: "namma-sandbox/abc", url: "https://res.cloudinary.com/demo/x.png", mimeType: "image/png", size: 9 });
});

test("missing settings fail with a clear error", async () => {
  await assert.rejects(() => saveToCloudinary(Buffer.from("x"), "image/png", { env: {} }), /not configured/);
});

test("a rejected upload becomes a 502, without leaking details", async () => {
  const fetchFn = async () => ({ ok: false, status: 401, json: async () => ({ error: { message: "Invalid signature" } }) });
  await assert.rejects(
    () => saveToCloudinary(Buffer.from("x"), "image/png", { env: ENV, fetchFn }),
    (error) => error.status === 502 && !/signature/i.test(error.message),
  );
});