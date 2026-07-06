
import mongoose from "mongoose";

const logSchema = new mongoose.Schema(
{
    campaign:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"Campaign"
    },

    recipient:String,

   status:{
        type:String,
        enum:[
            "PENDING",
            "SENT",
            "FAILED",
            "OPENED"
        ],
        default:"PENDING"
    },

    sentAt:Date,

    openedAt:Date,

    errorMessage:String
},
{timestamps:true}
);

const Log = mongoose.models.Log || mongoose.model("Log", logSchema);
export default Log;