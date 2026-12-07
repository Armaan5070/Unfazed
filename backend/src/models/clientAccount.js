import mongoose from "mongoose";

const clientAccountSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            trim: true
        },
        username: {
            type: String,
            lowercase: true,
            trim: true,
            unique: true,
            sparse: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            required: true,
            select: false
        }
    },
    { timestamps: true }
);

export default mongoose.model("ClientAccount", clientAccountSchema);
