import mongoose from "mongoose";

const therapistSubscriptionSchema = new mongoose.Schema(
    {
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true,
            index: true
        },
        planKey: {
            type: String,
            enum: ["solo", "practice"],
            required: true
        },
        razorpayMode: {
            type: String,
            enum: ["test", "live"],
            required: true
        },
        razorpayPlanId: {
            type: String,
            required: true
        },
        razorpaySubscriptionId: {
            type: String,
            required: true,
            unique: true
        },
        status: {
            type: String,
            enum: [
                "created",
                "authenticated",
                "active",
                "pending",
                "halted",
                "paused",
                "cancelled",
                "completed",
                "expired"
            ],
            default: "created"
        },
        currentStart: Date,
        currentEnd: Date,
        cancelAtCycleEnd: {
            type: Boolean,
            default: false
        },
        lastPaymentId: String
    },
    { timestamps: true }
);

export default mongoose.model(
    "TherapistSubscription",
    therapistSubscriptionSchema
);
