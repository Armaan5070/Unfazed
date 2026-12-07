import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
    {
        clientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Client",
            required: true
        },
        therapistId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Therapist",
            required: true
        },
        senderType: {
            type: String,
            enum: ["client", "therapist"],
            required: true
        },
        senderId: {
            type: mongoose.Schema.Types.ObjectId,
            required: true
        },
        appointmentId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Appointment",
            default: null
        },
        body: {
            type: String,
            required: true,
            trim: true,
            maxlength: 4000
        },
        readAt: {
            type: Date,
            default: null
        }
    },
    { timestamps: true }
);

chatMessageSchema.index({ clientId: 1, createdAt: 1 });

export default mongoose.model("ChatMessage", chatMessageSchema);
