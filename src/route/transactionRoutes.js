import express from "express";
import { protect } from "../middleware/authMiddleware.js";
import { getTransactionStats } from "../controller/transactionController.js";

const router = express.Router();

router.get("/stats", protect, getTransactionStats);

export default router;
