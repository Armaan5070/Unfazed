import ChatMessage from "../models/chatMessage.js";
import Client from "../models/client.js";

const findTherapistClient = (therapistId, clientId) =>
    Client.findOne({ _id: clientId, therapistId });

export const getTherapistChatMessages = async (req, res) => {
    try {
        const clientRecord = await findTherapistClient(
            req.user.userId,
            req.params.clientId
        );
        if (!clientRecord) {
            return res.status(404).json({ message: "Conversation not found." });
        }

        await ChatMessage.updateMany(
            {
                clientId: clientRecord._id,
                senderType: "client",
                readAt: null
            },
            { $set: { readAt: new Date() } }
        );

        const messages = await ChatMessage.find({ clientId: clientRecord._id })
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();

        return res.status(200).json(messages.reverse());
    } catch (error) {
        console.error("Get therapist chat messages error:", error);
        return res.status(500).json({ message: "Could not load conversation messages." });
    }
};

export const sendTherapistMessage = async (req, res) => {
    try {
        const clientRecord = await findTherapistClient(
            req.user.userId,
            req.params.clientId
        );
        if (!clientRecord) {
            return res.status(404).json({ message: "Conversation not found." });
        }

        const body = typeof req.body.body === "string"
            ? req.body.body.trim()
            : "";
        if (!body || body.length > 4000) {
            return res.status(400).json({
                message: "Messages must contain between 1 and 4000 characters."
            });
        }

        const message = await ChatMessage.create({
            clientId: clientRecord._id,
            therapistId: req.user.userId,
            senderType: "therapist",
            senderId: req.user.userId,
            body
        });

        return res.status(201).json(message);
    } catch (error) {
        console.error("Send therapist message error:", error);
        return res.status(500).json({ message: "Could not send your message." });
    }
};
