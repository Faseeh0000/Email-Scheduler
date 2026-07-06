import express from "express";
import validate from "../validation/validate.js";
import { addRecipientsSchema } from "../validation/recipentValidation.js";
import {
  createRecipent,
  getRecipents,
  searchRecipients,
  updateRecipent,
  deleteRecipent,
  createbulkRecipients
} from "../controller/recipentController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/bulk", protect, createbulkRecipients);

router.post("/", protect,validate(addRecipientsSchema), createRecipent);

router.get("/", protect, getRecipents);

router.get("/search", protect, searchRecipients);

router.put("/:id",protect,updateRecipent);

router.delete("/:id",protect,deleteRecipent);

export default router;