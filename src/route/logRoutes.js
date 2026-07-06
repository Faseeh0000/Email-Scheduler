import express from "express";
import {
    getCampaignLogs,
    markOpened,
    getStats
} from "../controller/logController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();


router.get("/campaign/:id", protect, getCampaignLogs);
router.get( "/open/:id", markOpened );
router.get("/stats", protect, getStats);
export default router;
