
import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { handleStripeWebhook } from "./middleware/stripeWebhook.js";
import subscriptionRoutes from "./route/subscriptionRoutes.js";
import authRoutes from "./route/authRoutes.js";
import listRoutes from "./route/listRoutes.js";
import campaignRoutes from "./route/campaignRoutes.js";
import logRoutes from "./route/logRoutes.js";
import recipentRoutes from "./route/recipentRoutes.js";
import transactionRoutes from "./route/transactionRoutes.js";
const app = express();


app.post(
    "/api/subscription/webhook",
    express.raw({ type: "application/json" }),
    handleStripeWebhook
);

app.use(express.json());

app.use("/api/subscription", subscriptionRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/lists", listRoutes);
app.use("/api/campaigns", campaignRoutes);
app.use("/api/logs", logRoutes);
app.use("/api/recipents", recipentRoutes);
app.use("/api/transaction", transactionRoutes);

export default app;