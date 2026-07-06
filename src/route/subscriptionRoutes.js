
import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import {
    getPlans,
    getSubscriptionStatus,
    createCheckoutSession,
    cancelSubscription
} from "../controller/subscriptionController.js";

const router = express.Router();

router.get("/plans", getPlans);

router.get("/status", protect, getSubscriptionStatus);
router.post("/checkout", protect, createCheckoutSession);
router.post("/cancel", protect, cancelSubscription);

export default router;
