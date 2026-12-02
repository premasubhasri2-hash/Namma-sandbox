import { Router } from "express";
import { authenticate } from "../middleware/authenticate.js";
import * as insights from "../controllers/insightsController.js";

const router = Router();

router.use(authenticate);
router.get("/summary", insights.summary);
router.get("/simulations", insights.simulations);

export default router;