import agenda from "../../config/agenda.js";
import User from "../../model/User.js";

const PLAN_EMAIL_LIMITS = {
  FREE: 100,
  STARTER: 2000,
  PRO: 5000,
  BUSINESS: 15000,
};

agenda.define("reset-subscriptions", async (job) => {
  console.log("Running subscription reset job...");

  try {
    const now = new Date();

    const expiredUsers = await User.find({
      subscriptionEnd: { $lt: now },
      subscriptionStatus: "ACTIVE"
    });

    if (!expiredUsers.length) {
      console.log("No expired subscriptions found.");
      return;
    }

    console.log(
      `Found ${expiredUsers.length} expired subscription(s). Resetting...`,
    );

    for (const user of expiredUsers) {
      const emailLimit =
        PLAN_EMAIL_LIMITS[user.subscription] || PLAN_EMAIL_LIMITS.FREE;

      const subscriptionStart = new Date();
      const subscriptionEnd = new Date();
      subscriptionEnd.setDate(subscriptionEnd.getDate() + 30);

      user.emailsSent = 0;
      user.emailLimit = emailLimit;
      user.subscriptionStart = subscriptionStart;
      user.subscriptionEnd = subscriptionEnd;

      await user.save();

      console.log(
        `Reset user ${user._id}: plan=${user.subscription}, ` +
          `emailLimit=${emailLimit}, new cycle ends ${subscriptionEnd.toISOString()}`,
      );
    }

    console.log("Subscription reset job completed.");
  } catch (error) {
    console.error("Subscription reset job failed:", error.message);
  }
});

agenda.on("ready", async () => {
  await agenda.every("0 0 * * *", "reset-subscriptions");
  console.log("Scheduled: reset-subscriptions (daily at midnight)");
});
