import express from "express";
import validate from "../validation/validate.js";
import { createCampaignSchema } from "../validation/campaignValidation.js";
import {
createCampaign,
sendInstantCampaign,
getStats,
searchCampaigns,
getCampaign,
getCampaigns,
getCampaignsWithStats,
updateCampaign,
deleteCampaign
} from "../controller/campaignController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();
router.post("/",protect,validate(createCampaignSchema),createCampaign);

router.post("/instant",protect,sendInstantCampaign);

router.get("/:id/stats", protect, getStats);

router.get("/",protect,getCampaigns);

router.get("/search",protect,searchCampaigns);

router.get("/summary", protect, getCampaignsWithStats);

router.get("/:id",protect,getCampaign);


router.put("/:id",protect,updateCampaign);

router.delete("/:id",protect,deleteCampaign);


export default router;
