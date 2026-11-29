import mongoose from "mongoose";
import { Event } from "../../models/Event.js";
import { detectImageType } from "../storage/imageType.js";
import { saveImage } from "../storage/imageStorage.js";

const MAX_PHOTOS_PER_EVENT = 3;

const httpError = (status, message) => Object.assign(new Error(message), { status });

export async function addEventPhoto(eventId, file) {
  if (!mongoose.isValidObjectId(eventId)) throw httpError(400, "Invalid event id");
  if (!file) throw httpError(400, 'No photo received. Send it as a form field named "photo".');

  const event = await Event.findById(eventId);
  if (!event) throw httpError(404, "Event not found");
  if (event.photos.length >= MAX_PHOTOS_PER_EVENT) {
    throw httpError(400, `An event can have at most ${MAX_PHOTOS_PER_EVENT} photos`);
  }

  // Trust the file's bytes, not the type the browser claimed.
  const realType = detectImageType(file.buffer);
  if (!realType) throw httpError(400, "Only JPEG, PNG or WebP photos are allowed");

  const saved = await saveImage(file.buffer, realType);
  event.photos.push({ ...saved, uploadedAt: new Date() });
  await event.save();
  return event;
}
