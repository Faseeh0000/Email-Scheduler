
import Joi from "joi";

export const createCampaignSchema =
Joi.object({

    title: Joi.string()
        .required(),

    subject: Joi.string()
        .required(),

    message: Joi.string()
        .required(),

    scheduleTime: Joi.date()
        .required(),

    emailList: Joi.string()
        .required()

});