import Joi from "joi";
export const addRecipientsSchema = Joi.object({
    email: 
            Joi.string().email().required()
        .min(1)
        .required(),
        list:Joi.string()
});