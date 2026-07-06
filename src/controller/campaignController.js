import Campaign from "../model/Campaign.js";
import { scheduleCampaign } from "../services/scheduleService.js";
import { successResponse } from "../middleware/responseMiddleware.js";
import User from "../model/User.js";
import mongoose from "mongoose";
import Log from "../model/log.js";
import { sendEmail } from "../services/emailService.js";
import Recipient from "../model/Recipents.js";
export const createCampaign = async (req, res) => {
  const user = await User.findById(req.user.id);

  if (!user) {
    return res.status(404).json({ message: "User not found" });
  }
  if (user.emailsSent >= user.emailLimit) {
    return res.status(403).json({
      success: false,
      message: "Free email limit reached. Please upgrade your plan.",
    });
  }

  const campaign = await Campaign.create({
    ...req.body,
    user: req.user.id,
  });

  await scheduleCampaign(campaign._id, campaign.scheduleTime);

  return successResponse(res, "Campaign created successfully", campaign, 201);
};

export const sendInstantCampaign = async (req, res) => {

  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }
    if (user.emailsSent >= user.emailLimit) {
      return res.status(403).json({
        success: false,
        message: "Free email limit reached. Please upgrade your plan.",
      });
    }

    const { title, subject, message, emailList } = req.body;

    const campaign = await Campaign.create({
      title,
      subject,
      message,
      emailList: typeof emailList === 'object' ? emailList.id : emailList,
      user: req.user.id,
      scheduleTime: new Date(),
      status: "SENT",
    });

    const recipients = await Recipient.find({ list: campaign.emailList });

    if (!recipients.length) {
      campaign.status = "FAILED";
      await campaign.save();
      return res.status(400).json({ success: false, message: "No recipients found in the selected list" });
    }

    // Immediately send emails
    const sendPromises = recipients.map(async (recipient) => {
      // Check limits
      const currentUser = await User.findById(campaign.user);
      if (!currentUser || currentUser.emailsSent >= currentUser.emailLimit) {
        await Log.create({
          campaign: campaign._id,
          recipient: recipient.email,
          status: "FAILED",
          user: campaign.user,
          errorMessage: "EMAIL_LIMIT_EXCEEDED"
        });
        return;
      }

      const log = await Log.create({
        campaign: campaign._id,
        recipient: recipient.email,
        status: "PENDING",
        user: campaign.user,
      });

      try {
        const html = `
          <h2>${campaign.subject}</h2>
          <p>${campaign.message}</p>
          <img src="${process.env.BASE_URL}/api/logs/open/${log._id}" width="1" height="1" alt="" />
        `;

        await sendEmail(recipient.email, campaign.subject, html);

        log.status = "SENT";
        await log.save();

        await User.findByIdAndUpdate(campaign.user, { $inc: { emailsSent: 1 } });
      } catch (error) {
        log.status = "FAILED";
        log.errorMessage = error.message;
        await log.save();
      }
    });

    await Promise.all(sendPromises);

    return successResponse(res, "Campaign created successfully and Emails Sent", campaign, 201);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
};

export const getStats = async (req, res) => {
  try {
    const stats = await Log.aggregate([
      {
        $match: {
          campaign: new mongoose.Types.ObjectId(req.params.id),
        },
      },
      {
        $group: {
          _id: "$status",
          count: {
            $sum: 1,
          },
        },
      },
    ]);
    return successResponse(res, "Stats retrieved successfully", stats);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getCampaignsWithStats = async (req, res) => {
  try {
    const campaigns = await Campaign.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user.id) } },
      {
        $lookup: {
          from: "logs",
          localField: "_id",
          foreignField: "campaign",
          as: "logs",
        },
      },
      {
        $project: {
          title: 1,
          subject: 1,
          emailList: 1,
          totalEmails: { $size: "$logs" },
          sent: {
            $size: {
              $filter: {
                input: "$logs",
                as: "log",
                cond: { $eq: ["$$log.status", "SENT"] },
              },
            },
          },
        },
      },
    ]);

    return successResponse(
      res,
      "Campaigns with stats retrieved successfully",
      campaigns,
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getCampaigns = async (req, res) => {
  try {
    const campaigns = await Campaign.find({
      user: req.user.id,
    }).populate("emailList");

    return successResponse(res, "Campaigns retrieved successfully", campaigns);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const getCampaign = async (req, res) => {
  const campaign = await Campaign.findById(req.params.id).populate("emailList");

  return successResponse(res, "Campaign retrieved successfully", campaign);
};

export const updateCampaign = async (req, res) => {
  try {
    const campaign = await Campaign.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });

    return successResponse(res, "Campaign updated successfully", campaign);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteCampaign = async (req, res) => {
  try {
    await Campaign.findByIdAndDelete(req.params.id);

    return successResponse(res, "Campaign deleted successfully");
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

export const searchCampaigns = async (req, res) => {
  try {
    const keyword = req.query.keyword;

    const campaigns = await Campaign.find({
      title: {
        $regex: keyword,
        $options: "i",
      },
    });

    return successResponse(res, "Campaign search successful", campaigns);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};
