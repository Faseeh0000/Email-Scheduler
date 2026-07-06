const validate = (schema) => {
    return (req, res, next) => {
    
        const { error } = schema.validate(
            req.body,
            {
                abortEarly: false
            }
        );

        if (error) {
            return res.status(400).json({
                success: false,
                errors: error.details.map(
                    item => item.message
                )
            });
        }

        next();
    };
};

export default validate;