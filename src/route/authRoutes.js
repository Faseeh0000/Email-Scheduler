import express from "express";
import validate from "../validation/validate.js";
import { signup, login, forgotPassword,resetPassword } from "../controller/authController.js";
import { signupSchema, loginSchema, forgotPasswordSchema,resetPasswordSchema } from "../validation/authValidation.js";
const router = express.Router();

router.post("/signup",validate(signupSchema), signup);
router.post("/login",validate(loginSchema) ,login);
router.post("/forgot-password",validate(forgotPasswordSchema), forgotPassword );
router.post("/reset-password/:token", validate(resetPasswordSchema), resetPassword);
export default router;


