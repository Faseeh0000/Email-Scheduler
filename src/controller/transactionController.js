import Transaction from "../model/Transaction.js";
import {
  successResponse,
  errorResponse,
} from "../middleware/responseMiddleware.js";


export const getTransactionStats = async (req, res) => {
  try {
    const stats = await Transaction.aggregate([
      {
        $group: {
          _id: {
            year: { $year: "$createdAt" },
            month: { $month: "$createdAt" },
          },
          successfulPayments: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCEEDED"] }, 1, 0] },
          },
          failedPayments: {
            $sum: { $cond: [{ $eq: ["$status", "FAILED"] }, 1, 0] },
          },
          totalRevenue: {
            $sum: { $cond: [{ $eq: ["$status", "SUCCEEDED"] }, "$amount", 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          year: "$_id.year",
          month: "$_id.month",
          successfulPayments: 1,
          failedPayments: 1,
          totalRevenue: { $round: ["$totalRevenue", 2] },
        },
      },
      {
        $sort: { year: -1, month: -1 },
      },
    ]);

    return successResponse(
      res,
      "Monthly transaction statistics retrieved successfully",
      stats,
    );
  } catch (error) {
    return errorResponse(res, error.message);
  }
};
