import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: String,
    email: {
      type: String,
      unique: true,
    },
    password: String,

    resetPasswordToken: String,

    resetPasswordExpire: Date,
    subscription: {
      type: String,
      enum: ["FREE", "STARTER", "PRO", "BUSINESS"],
      default: "FREE",
    },

    emailsSent: {
      type: Number,
      default: 0,
    },

    emailLimit: {
      type: Number,
      default: 100,
    },

    stripeCustomerId: String,
    subscriptionStart: Date,
    subscriptionEnd: Date,
    stripeSubscriptionId: String,
    subscriptionStatus: {
      type: String,
      enum: ["NONE", "ACTIVE", "CANCELLED"],
      default: "NONE",
    },
  },
  { timestamps: true },
);

const User = mongoose.model("User", userSchema);
export default User;
