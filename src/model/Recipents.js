import mongoose from "mongoose";
const recipientSchema = new mongoose.Schema({

    email: {
        type: String,
        required: true,
        index: true
    },

    list: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "EmailList"
    },

    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User"
    }

}, { timestamps: true });

recipientSchema.index({ email: 1, list: 1 }, { unique: true });
const Recipent = mongoose.model("Recipient", recipientSchema);
export default Recipent;
