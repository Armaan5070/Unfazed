import mongoose from "mongoose";

const razorpayPlanSchema = new mongoose.Schema(
    {
        key: {
            type: String,
            required: true,
            unique: true
        },
        razorpayPlanId: {
            type: String,
            required: true,
            unique: true
        }
    },
    { timestamps: true }
);

export default mongoose.model("RazorpayPlan", razorpayPlanSchema);
