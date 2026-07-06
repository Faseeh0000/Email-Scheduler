import stripe from "../config/stripe.js";

export const createCustomer = async (email, name) => {
  const customer = await stripe.customers.create({
    email,
    name,
  });

  return customer;
};

export const createCheckoutSession = async (
  customerId,
  priceId,
  userId,
  plan,
) => {
  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    payment_method_types: ["card"],
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: `${process.env.CLIENT_URL}/payment-success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${process.env.CLIENT_URL}/payment-cancel`,
    metadata: {
      userId,
      plan,
    },
  });

  return session;
};

export const cancelSubscription = async (subscriptionId) => {
  const subscription = await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });

  return subscription;
};

export const retrieveSubscription = async (subscriptionId) => {
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  return subscription;
};

export const retrieveCustomer = async (customerId) => {
  const customer = await stripe.customers.retrieve(customerId);

  return customer;
};
