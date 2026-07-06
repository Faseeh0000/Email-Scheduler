import User from "../model/User.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendEmail } from "../services/emailService.js";
import { successResponse } from "../middleware/responseMiddleware.js";

export const signup = async(req,res)=>{

    const {name,email,password} = req.body;

    const hashedPassword =
    await bcrypt.hash(password,10);

    const user = await User.create({
        name,
        email,
        password:hashedPassword
    });

    return successResponse(
        res,
        "User registered successfully",
        user,
        201
    );
};

export const login = async(req,res)=>{

    const {email,password} = req.body;

    const user =
    await User.findOne({email});

    if(!user){
        return res.status(404).json({
            message:"User not found"
        });
    }

    const match =
    await bcrypt.compare(
        password,
        user.password
    );

    if(!match){
        return res.status(400).json({
            message:"Invalid Credentials"
        });
    }

    const token = jwt.sign(
        {id:user._id},
        process.env.JWT_SECRET,
        {expiresIn:"7d"}
    );

    return successResponse(
        res,
        "Login successful",
        { token }
    );
};

export const forgotPassword = async ( req, res) => {

    const { email } = req.body;

    const user = await User.findOne({ email });

    if (!user) {

        return res.status(404).json({
            message:"User not found"
        });

    }

    const resetToken = crypto.randomBytes(32) .toString("hex");
    user.resetPasswordToken = resetToken;
    user.resetPasswordExpire =Date.now() + 10 * 60 * 1000;

    await user.save();

    const resetUrl =`${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    const html = `
        <h2>Password Reset</h2>

        <p>
            Click the link below:
        </p>

        <a href="${resetUrl}">
            Reset Password
        </a>

        <p>
            This link expires in 10 minutes.
        </p>
    `;

    await sendEmail(
        user.email,
        "Password Reset",
        html
    );

    return successResponse(
        res,
        "Reset link sent successfully"
    );

};


export const resetPassword = async(req,res)=>{

    const { token } = req.params;

    const { password } = req.body;

    const user = await User.findOne({ 
        resetPasswordToken:token,
    });

    if(!user){

        return res.status(400).json({
            message:
            "Invalid or expired token"
        });

    }

    const hashedPassword =
    await bcrypt.hash(
        password,
        10
    );

    user.password = hashedPassword;

    user.resetPasswordToken = undefined;

    user.resetPasswordExpire = undefined;

    await user.save();

    return successResponse(
        res,
        "Password reset successful"
    );

};