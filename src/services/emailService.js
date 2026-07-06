import dotenv from "dotenv";
import nodemailer from "nodemailer";

dotenv.config();

const getTransporter = () => {
    const emailUser = process.env.EMAIL_USER;
    const emailPass = process.env.EMAIL_PASS;

    console.log("emailService: EMAIL_USER set:", !!emailUser);
    console.log("emailService: EMAIL_PASS set:", !!emailPass);

    if (!emailUser || !emailPass) {
        throw new Error("Missing SMTP credentials: EMAIL_USER or EMAIL_PASS");
    }

    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: emailUser,
            pass: emailPass,
        },
    });
};

export const sendEmail = async (to, subject, html) => {
    const transporter = getTransporter();

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to,
        subject,
        html: html,
    });
};