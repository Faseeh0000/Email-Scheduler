import User from "../model/User.js";
import {
  successResponse,
  errorResponse,
} from "../middleware/responseMiddleware.js";
import {
  createCustomer,
  createCheckoutSession as createSession,
  cancelSubscription as cancelSub,
  retrieveSubscription,
} from "../services/stripeService.js";

const PLAN_CONFIG = {
  STARTER: {
    priceId: process.env.STARTER_PRICE_ID,
    emailLimit: 2000,
  },
  PRO: {
    priceId: process.env.PRO_PRICE_ID,
    emailLimit: 5000,
  },
  BUSINESS: {
    priceId: process.env.BUSINESS_PRICE_ID,
    emailLimit: 15000,
  },
};

export const getPlans = async (req, res) => {
  try {
    const plans = [
      {
        name: "FREE",
        price: 0,
        emailLimit: 100,
        features: [
          "100 emails per cycle",
          "Basic campaign scheduling",
          "Email open tracking",
        ],
      },
      {
        name: "STARTER",
        price: 9.99,
        emailLimit: 2000,
        features: [
          "2,000 emails per cycle",
          "Priority email delivery",
          "Advanced analytics",
          "Email open tracking",
        ],
      },
      {
        name: "PRO",
        price: 29.99,
        emailLimit: 5000,
        features: [
          "5,000 emails per cycle",
          "Priority email delivery",
          "Advanced analytics",
          "Email open tracking",
          "Dedicated support",
        ],
      },
      {
        name: "BUSINESS",
        price: 79.99,
        emailLimit: 15000,
        features: [
          "15,000 emails per cycle",
          "Highest priority delivery",
          "Full analytics suite",
          "Email open tracking",
          "24/7 dedicated support",
          "Custom branding",
        ],
      },
    ];

    return successResponse(res, "Plans retrieved successfully", plans);
  } catch (error) {
    return errorResponse(res, error.message);
  }
};

export const createCheckoutSession = async (req, res) => {
  try {
    const { plan } = req.body;

    if (!plan || plan === "FREE") {
      return errorResponse(
        res,
        "Invalid plan. Choose STARTER, PRO, or BUSINESS.",
        400,
      );
    }

    const planConfig = PLAN_CONFIG[plan];

    if (!planConfig) {
      return errorResponse(
        res,
        "Invalid plan. Choose STARTER, PRO, or BUSINESS.",
        400,
      );
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return errorResponse(res, "User not found.", 404);
    }

    if (!user.stripeCustomerId) {
      const customer = await createCustomer(user.email, user.name);

      user.stripeCustomerId = customer.id;
      await user.save();
    }

    const session = await createSession(
      user.stripeCustomerId,
      planConfig.priceId,
      user._id.toString(),
      plan,
    );

    return successResponse(res, "Checkout session created successfully", {
      sessionId: session.id,
      url: session.url,
    });
  } catch (error) {
    return errorResponse(res, error.message);
  }
};

export const getSubscriptionStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "subscription emailsSent emailLimit stripeSubscriptionId subscriptionStatus subscriptionStart subscriptionEnd",
    );

    if (!user) {
      return errorResponse(res, "User not found.", 404);
    }

    const statusData = {
      subscription: user.subscription,
      emailsSent: user.emailsSent,
      emailLimit: user.emailLimit,
      subscriptionStatus: user.subscriptionStatus,
      subscriptionStart: user.subscriptionStart,
      subscriptionEnd: user.subscriptionEnd,
    };

    if (user.stripeSubscriptionId) {
      try {
        const stripeSub = await retrieveSubscription(user.stripeSubscriptionId);

        statusData.stripeStatus = stripeSub.status;
        statusData.cancelAtPeriodEnd = stripeSub.cancel_at_period_end;
        statusData.currentPeriodEnd = new Date(
          stripeSub.current_period_end * 1000,
        );
      } catch (stripeError) {
        statusData.stripeStatus = "unavailable";
      }
    }

    return successResponse(
      res,
      "Subscription status retrieved successfully",
      statusData,
    );
  } catch (error) {
    return errorResponse(res, error.message);
  }
};

export const cancelSubscription = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return errorResponse(res, "User not found.", 404);
    }

    if (!user.stripeSubscriptionId) {
      return errorResponse(res, "No active subscription to cancel.", 400);
    }

    const subscription = await cancelSub(user.stripeSubscriptionId);

    user.subscriptionStatus = "CANCELLED";
    await user.save();

    return successResponse(
      res,
      "Subscription cancelled successfully. Access continues until the current billing period ends.",
      {
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      },
    );
  } catch (error) {
    return errorResponse(res, error.message);
  }
};
