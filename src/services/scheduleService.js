import agenda from "../config/agenda.js";

export const scheduleCampaign = async (
    campaignId,
    scheduleTime
) => {

    await agenda.schedule(
        scheduleTime,
        "send-campaign",
        {
            campaignId
        }
    );

    console.log(`Scheduled campaign ${campaignId} at ${scheduleTime}`);

};