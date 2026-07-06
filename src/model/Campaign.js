import mongoose from "mongoose";

const campaignSchema = new mongoose.Schema(
{
    title:String,

    subject:String,

    message:String,

    scheduleTime:Date,

    status:{
        type:String,
        enum:["PENDING","SENT","REJECT","FAILED"],
        default:"PENDING"
    },

    emailList:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"EmailList"
    },

    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }
},
{timestamps:true}
);

const Campaign = mongoose.model("Campaign",campaignSchema);
export default Campaign;