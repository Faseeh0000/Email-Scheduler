import express from "express";
import validate from "../validation/validate.js";
import { createListSchema } from "../validation/listValidation.js";
import {
  createList,
  getLists,
  searchRecipients,
  updateList,
  deleteList
} from "../controller/listController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/", protect, createList);

router.get("/", protect, getLists);

router.get("/search", protect, searchRecipients);

router.put("/:id",protect,updateList);

router.delete("/:id",protect,deleteList);

export default router;