
import Joi from "joi";

export const createListSchema = Joi.object({

    name: Joi.string()
        .required()


});