import Campaign from "../model/Campaign.js";
import Log from "../model/log.js";
import { successResponse } from "../middleware/responseMiddleware.js";

export const getCampaignLogs = async (req, res) => {
  const page = Number(req.query.page) || 1;

  const limit = Number(req.query.limit) || 10;

  const skip = (page - 1) * limit;

  const logs = await Log.find({ campaign: req.params.id })
    .skip(skip)
    .limit(limit)
    .sort({
      createdAt: -1,
    });

  const total = await Log.countDocuments({ campaign: req.params.id });

  return successResponse(
    res,
    "Campaign logs retrieved successfully",
    {
      total,
      page,
      pages: Math.ceil(total / limit),
      logs,
    }
  );
};

export const markOpened = async (req, res) => {
  try {
    const log = await Log.findById(req.params.id);

    if (log && log.status !== "OPENED") {
      log.status = "OPENED";

      log.openedAt = new Date();

      await log.save();
    }

    res.set("Content-Type", "image/gif");

    res.send(
      Buffer.from("R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw==", "base64"),
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

// export const getStats = async (req, res) => {
//   try {

//     const [sent, opened, failed, pending] = await Promise.all([
//       Log.countDocuments({ status: "SENT", user: req.params.id }),
//       Log.countDocuments({ status: "OPENED", user:req.params.id }),
//       Log.countDocuments({ status: "FAILED", user:req.params.id }),
//       Log.countDocuments({ status: "PENDING", user:req.params.id }),

//     ]);

//     return successResponse(
//       res,
//       "Stats retrieved successfully",
//       {
//         sent,
//         opened,
//         failed,
//         pending,

//       }
//     );
//   } catch (error) {
//     res.status(500).json({ error: error.message });
//   }
// };

export const getStats = async (req, res) => {
  try {

    const stats = await Log.aggregate([
      {
        $group: {
          _id: "$status", total: { $sum: 1 }
        }
      }
    ]);

    return successResponse(
      res,
      "Stats retrieved successfully",
      stats
    );
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};