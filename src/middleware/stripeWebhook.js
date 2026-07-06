import stripe from "../config/stripe.js";
import User from "../model/User.js";
import Transaction from "../model/Transaction.js";

const PLAN_EMAIL_LIMITS = {
  FREE: 100,
  STARTER: 2000,
  PRO: 5000,
  BUSINESS: 15000,
};

export const handleStripeWebhook = async (req, res) => {
  const sig = req.headers["stripe-signature"];

  let event;

  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    console.error("Webhook signature verification failed:", error.message);
    return res.status(400).json({
      message: `Webhook Error: ${error.message}`,
    });
  }

  try {
         await Transaction.create({
    data: event.data.object,
  });
    switch (event.type) {
      case "checkout.session.completed":
        await handleCheckoutCompleted(event.data.object);
        break;

      case "customer.subscription.created":
        await handleSubscriptionCreated(event.data.object);
        break;

      case "customer.subscription.updated":
        await handleSubscriptionUpdated(event.data.object);
        break;

      case "customer.subscription.deleted":
        await handleSubscriptionDeleted(event.data.object);
        break;

      case "invoice.payment_succeeded":
        await handlePaymentSucceeded(event.data.object);
        break;

      case "invoice.payment_failed":
        await handlePaymentFailed(event.data.object);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  } catch (error) {
    console.error(
      `Error processing webhook event ${event.type}:`,
      error.message,
    );
  }

  res.status(200).json({ received: true });
};

const handleCheckoutCompleted = async (session) => {
  const { userId, plan } = session.metadata;

  if (!userId || !plan) {
    console.log("Checkout session missing userId or plan in metadata.");
    return;
  }

  const emailLimit = PLAN_EMAIL_LIMITS[plan] || 100;

  const subscriptionStart = new Date();
  const subscriptionEnd = new Date();
  subscriptionEnd.setDate(subscriptionEnd.getDate() + 30);

  await User.findByIdAndUpdate(userId, {
    subscription: plan,
    stripeSubscriptionId: session.subscription,
    subscriptionStatus: "ACTIVE",
    subscriptionStart,
    subscriptionEnd,
    emailLimit,
    emailsSent: 0,
  });

  console.log(`Checkout completed: User ${userId} → ${plan} plan`);
};

const handleSubscriptionCreated = async (subscription) => {
  const customerId = subscription.customer;

  const user = await User.findOne({ stripeCustomerId: customerId });

  if (!user) {
    console.log(
      `Subscription created but no user found for customer: ${customerId}`,
    );
    return;
  }

  if (user.subscriptionStatus !== "ACTIVE") {
    user.stripeSubscriptionId = subscription.id;
    user.subscriptionStatus = "ACTIVE";
    user.subscriptionStart = new Date(subscription.current_period_start * 1000);
    user.subscriptionEnd = new Date(subscription.current_period_end * 1000);

    await user.save();

    console.log(`Subscription created: User ${user._id} confirmed active`);
  }
};

const handleSubscriptionUpdated = async (subscription) => {
  const customerId = subscription.customer;

  const user = await User.findOne({ stripeCustomerId: customerId });

  if (!user) {
    console.log(
      `Subscription updated but no user found for customer: ${customerId}`,
    );
    return;
  }

  user.subscriptionStart = new Date(subscription.current_period_start * 1000);
  user.subscriptionEnd = new Date(subscription.current_period_end * 1000);

  if (subscription.status === "active") {
    user.subscriptionStatus = "ACTIVE";
  } else if (
    subscription.status === "canceled" ||
    subscription.cancel_at_period_end
  ) {
    user.subscriptionStatus = "CANCELLED";
  }

  await user.save();

  console.log(
    `Subscription updated: User ${user._id}, Stripe status: ${subscription.status}`,
  );
};

const handleSubscriptionDeleted = async (subscription) => {
  const customerId = subscription.customer;

  const user = await User.findOne({ stripeCustomerId: customerId });

  if (!user) {
    console.log(
      `Subscription deleted but no user found for customer: ${customerId}`,
    );
    return;
  }

  user.subscription = "FREE";
  user.subscriptionStatus = "NONE";
  user.stripeSubscriptionId = undefined;
  user.emailLimit = PLAN_EMAIL_LIMITS.FREE;
  user.emailsSent = 0;
  user.subscriptionStart = undefined;
  user.subscriptionEnd = undefined;

  await user.save();

  console.log(`Subscription deleted: User ${user._id} reset to FREE plan`);
};

const handlePaymentSucceeded = async (invoice) => {
  const customerId = invoice.customer;

  const user = await User.findOne({ stripeCustomerId: customerId });

  if (!user) {
    console.log(
      `Payment succeeded but no user found for customer: ${customerId}`,
    );
    return;
  }

  if (invoice.subscription) {
    const subscriptionStart = new Date();
    const subscriptionEnd = new Date();
    subscriptionEnd.setDate(subscriptionEnd.getDate() + 30);

    user.subscriptionStart = subscriptionStart;
    user.subscriptionEnd = subscriptionEnd;
    user.emailsSent = 0;
    user.subscriptionStatus = "ACTIVE";
  }

  const transaction = new Transaction({
    userId: user._id,
    stripeCustomerId: user.stripeCustomerId,
    stripeSubscriptionId: user.stripeSubscriptionId,
    stripeInvoiceId: invoice.id,
    stripePaymentIntentId: invoice.payment_intent,
    amount: (invoice.amount_paid || invoice.total || 0) / 100,
    status: "SUCCEEDED",
    failureReason: null,
    subscriptionPeriodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : null,
    subscriptionPeriodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : null,
  });

  await transaction.save();

  if (!user.transactions) {
    user.transactions = [];
  }
  user.transactions.push(transaction._id);
  await user.save();

  console.log(`Payment succeeded: User ${user._id} subscription renewed and transaction recorded`);
};

const handlePaymentFailed = async (invoice) => {
  const customerId = invoice.customer;

  const user = await User.findOne({ stripeCustomerId: customerId });

  if (!user) {
    console.log(`Payment failed but no user found for customer: ${customerId}`);
    return;
  }

  user.subscriptionStatus = "CANCELLED";

  const transaction = new Transaction({
    userId: user._id,
    stripeCustomerId: user.stripeCustomerId,
    stripeSubscriptionId: user.stripeSubscriptionId,
    stripeInvoiceId: invoice.id,
    stripePaymentIntentId: invoice.payment_intent,
    amount: (invoice.amount_paid || invoice.total || 0) / 100,
    status: "FAILED",
    failureReason: invoice.last_payment_error?.message || "Payment attempt failed",
    subscriptionPeriodStart: invoice.period_start ? new Date(invoice.period_start * 1000) : null,
    subscriptionPeriodEnd: invoice.period_end ? new Date(invoice.period_end * 1000) : null,
  });

  await transaction.save();

  if (!user.transactions) {
    user.transactions = [];
  }
  user.transactions.push(transaction._id);
  await user.save();

  console.log(`Payment failed: User ${user._id} subscription marked CANCELLED and transaction recorded`);
};
