
import mongoose from "mongoose";

const emailListSchema = new mongoose.Schema(
{
    name:String,

    user:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    }
},
{timestamps:true}
);

const  EmailList = mongoose.model("EmailList",emailListSchema);

export default  EmailList ;
