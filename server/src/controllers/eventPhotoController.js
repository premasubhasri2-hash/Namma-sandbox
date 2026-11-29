import * as eventPhotoService from "../services/events/eventPhotoService.js";

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const addPhoto = wrap(async (req, res) => {
  const event = await eventPhotoService.addEventPhoto(req.params.id, req.file);
  res.status(201).json({ data: event });
});
