import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    stripeSubscriptionId: {
      type: String,
    },
    stripeInvoiceId: {
      type: String,
    },
    stripePaymentIntentId: {
      type: String,
    },
    amount: {
      type: Number,
    },
    currency: {
      type: String,
      default: "usd",
    },
    status: {
      type: String,
      enum: ["SUCCEEDED", "FAILED"],
      required: true,
    },
    failureReason: {
      type: String,
    },
    subscriptionPeriodStart: {
      type: Date,
    },
    subscriptionPeriodEnd: {
      type: Date,
    },
    data:{ type:Object},
  },
  { timestamps: true }
);

export default mongoose.model("Transaction", transactionSchema);
