const Joi = require('joi');
const message =
    "Password must contain at least 1 uppercase letter, 1 lowercase letter, 1 digit, 1 special character, and be at least 8 characters long.";


    const registerScheme = Joi.object({
    email: Joi.string().email().required(), // Email field
    password: Joi.string()
        .regex(/^(?=.*\d)(?=.*[!@#$%^&*])(?=.*[a-z])(?=.*[A-Z]).{8,}$/)
        .message("Password must contain at least one number, one uppercase letter, one special character, and be at least 8 characters long.")
        .required(), // Password field with regex
    username: Joi.string().optional()
}).options({ stripUnknown: true });

const loginScheme = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string()
        .regex(/^(?=.*\d)(?=.*[!@#$%^&*])(?=.*[a-z])(?=.*[A-Z]).{8,}$/)
        .message(message)
        .required(),
    rememberMe: Joi.boolean().optional()
});

const forgetPasswordScheme = Joi.object({
    email: Joi.string().email().required(),
});

const resetPasswordScheme = Joi.object({
    token: Joi.string().required(),
    newPassword: Joi.string()
        .regex(/^(?=.*\d)(?=.*[!@#$%^&*])(?=.*[a-z])(?=.*[A-Z]).{8,}$/)
        .message(message)
        .required(),
});

module.exports = {
    registerScheme: registerScheme,
    loginScheme: loginScheme,
    forgetPasswordScheme: forgetPasswordScheme,
    resetPasswordScheme: resetPasswordScheme
}