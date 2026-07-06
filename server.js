import dotenv from "dotenv";

 dotenv.config();
import "./src/services/Jobs/emailJob.js";
import "./src/services/Jobs/subscriptionJob.js";
import connectDB from "./src/config/db.js";
import app from "./src/app.js";
import agenda from "./src/config/agenda.js";

await connectDB();

    try {
        await agenda.start();
        console.log("Agenda started");
    } catch (err) {
        console.error("Agenda failed to start:", err);
    }


app.listen(process.env.PORT || 5000, () => {
    console.log("Server Running On Port", process.env.PORT || 5000);
});