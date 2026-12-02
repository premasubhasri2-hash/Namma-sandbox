import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { createEventSchema, updateStatusSchema } from "../validators/eventSchemas.js";
import { authenticate } from "../middleware/authenticate.js";
import { requireRole } from "../middleware/roles.js";
import { uploadPhoto } from "../middleware/upload.js";
import * as eventPhotos from "../controllers/eventPhotoController.js";
import * as events from "../controllers/eventController.js";

const router = Router();

// Reporting needs a signed-in user, so every event records who created it.
router.post("/", authenticate, validate(createEventSchema), events.createEvent);
router.get("/", events.listEvents);
router.get("/nearby", events.nearbyEvents); // must come before "/:id"
router.get("/:id", events.getEvent);
router.get("/:id/nearest-roads", events.nearestRoadsForEvent);
router.patch("/:id/status", authenticate, requireRole("operator", "admin"), validate(updateStatusSchema), events.updateEventStatus);
router.post("/:id/photo", authenticate, uploadPhoto, eventPhotos.addPhoto);

export default router;
