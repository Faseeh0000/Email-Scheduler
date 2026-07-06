
import agenda from "../../config/agenda.js";
import Campaign from "../../model/Campaign.js";
import Recipient from "../../model/Recipents.js";
import Log from "../../model/log.js";
import { sendEmail } from "../emailService.js";
import pLimit from "p-limit";
import User from "../../model/User.js";

agenda.define("send-campaign", async (job) => {
  console.log("JOB EXECUTED");
  const { campaignId } = job.attrs.data;
  try {
    const campaign = await Campaign.findById(campaignId);

    if (!campaign) {
      console.log(`Campaign not found: ${campaignId}`);
      return;
    }

    const recipients = await Recipient.find({
      list: campaign.emailList._id || campaign.emailList,
    });

    if (!recipients.length) {
      console.log(`No recipients found for list ${campaign.emailList}`);

      campaign.status = "FAILED";
      await campaign.save();

      return;
    }

    const limit = pLimit(50);


    let limitExceeded = false;

    const tasks = recipients.map((recipient) =>
      limit(async () => {

        const user = await User.findById(campaign.user);

        if (!user || user.emailsSent >= user.emailLimit) {
          limitExceeded = true;

          await Log.create({
            campaign: campaign._id,
            recipient: recipient.email,
            status: "FAILED",
            user: campaign.user,
            errorMessage: "EMAIL_LIMIT_EXCEEDED"
          });

          console.log(`Email limit exceeded for user ${campaign.user}. Skipping ${recipient.email}`);
          return;
        }

        if (limitExceeded) {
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

            <img
              src="${process.env.BASE_URL}/api/logs/open/${log._id}"
              width="1"
              height="1"
              alt=""
            />
          `;

          const info = await sendEmail(recipient.email, campaign.subject, html);
          if (info && info.rejected &&
            info.rejected.includes(recipient.email)) {
            log.status = "REJECT";
            log.errorMessage =
              "Email address rejected instantly by SMTP server (e.g. Domain doesn't exist).";
            await log.save();
            return;
          }

          log.status = "SENT";
          await log.save();


          await User.findByIdAndUpdate(
            campaign.user,
            {
              $inc: {
                emailsSent: 1
              }
            }
          );

        } catch (error) {
          log.status = "FAILED";
          log.errorMessage = error.message;

          await log.save();

          console.error(`Failed sending to ${recipient.email}`, error.message);
        }
      }),
    );

    await Promise.all(tasks);

    const failedCount = await Log.countDocuments({
      campaign: campaign._id,
      status: "FAILED",
    });

    campaign.status = failedCount > 0 ? "PARTIALLY_SENT" : "SENT";

    await campaign.save();
  } catch (error) {
    console.error(`Campaign Job Error (${campaignId}):`, error);

    await Campaign.findByIdAndUpdate(campaignId, {
      status: "FAILED",
    });
  }
});
