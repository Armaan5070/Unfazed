import bcrypt from "bcrypt";
import fs from "fs";
import jwt from "jsonwebtoken";
import path from "path";
import Appointment from "../models/booking.js";
import ChatMessage from "../models/chatMessage.js";
import Client from "../models/client.js";
import ClientAccount from "../models/clientAccount.js";
import Therapist from "../models/Therapist.js";
import Invoice from "../models/invoice.js";
import Payment from "../models/payment.js";
import { generateInvoicePDF } from "../services/invoiceservice.js";

const normalizeEmail = (email) => email.trim().toLowerCase();
const normalizeUsername = (username) => username.trim().toLowerCase();

const accountToken = (account) => jwt.sign(
    { userId: account._id, role: "client" },
    process.env.JWT_SECRET_KEY,
    { expiresIn: "7h" }
);

const accountResponse = (account) => ({
    _id: account._id,
    name: account.name || account.username,
    username: account.username || "",
    email: account.email
});

export const registerClientAccount = async (req, res) => {
    try {
        const username = typeof req.body.username === "string"
            ? normalizeUsername(req.body.username)
            : "";
        const email = typeof req.body.email === "string"
            ? normalizeEmail(req.body.email)
            : "";
        const password = req.body.password;

        if (
            !/^[a-z0-9._-]{3,32}$/.test(username) ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
            typeof password !== "string" ||
            password.length < 8 ||
            Buffer.byteLength(password, "utf8") > 72
        ) {
            return res.status(400).json({
                message: "Use a 3-32 character username, a valid email, and a password between 8 and 72 characters."
            });
        }

        const existingAccount = await ClientAccount.findOne({
            $or: [{ email }, { username }]
        }).select("_id");
        if (existingAccount) {
            return res.status(409).json({
                message: "That username or email is already in use. Please sign in or choose another."
            });
        }

        const passwordHash = await bcrypt.hash(password, 10);
        const account = await ClientAccount.create({
            name: username,
            username,
            email,
            passwordHash
        });

        return res.status(201).json({
            message: "Your client account has been created.",
            token: accountToken(account),
            account: accountResponse(account)
        });
    } catch (error) {
        console.error("Register client account error:", error);
        if (error.code === 11000) {
            return res.status(409).json({
                message: "That username or email is already in use."
            });
        }
        return res.status(500).json({ message: "Could not create the client account." });
    }
};

export const loginClientAccount = async (req, res) => {
    try {
        const identifier = typeof req.body.identifier === "string"
            ? req.body.identifier.trim().toLowerCase()
            : typeof req.body.email === "string"
                ? normalizeEmail(req.body.email)
            : "";
        const password = req.body.password;

        if (!identifier || typeof password !== "string") {
            return res.status(400).json({
                message: "Enter your username or email and password."
            });
        }

        const account = await ClientAccount.findOne({
            $or: [
                { username: identifier },
                { email: identifier }
            ]
        })
            .select("+passwordHash");
        if (!account || !(await bcrypt.compare(password, account.passwordHash))) {
            return res.status(401).json({
                message: "Username/email or password is incorrect."
            });
        }

        return res.status(200).json({
            message: "Signed in successfully.",
            token: accountToken(account),
            account: accountResponse(account)
        });
    } catch (error) {
        console.error("Client account login error:", error);
        return res.status(500).json({ message: "Could not sign in." });
    }
};

const getLinkedClientRecords = async (account) => {
    return Client.find({
        accountId: account._id,
        $or: [
            { accountLinkConfirmed: true },
            { accountLinkedAt: { $type: "date" } }
        ]
    })
        .populate("therapistId", "name slug profileImageUrl onlineStatus")
        .sort({ createdAt: -1 })
        .lean();
};

const getClientHistoryQuery = (clients) => ({
    $or: clients.map((record) => ({
        clientId: record._id,
        ...(
            record.accountLinkConfirmed || !record.accountLinkedAt
                ? {}
                : { createdAt: { $gte: record.accountLinkedAt } }
        )
    }))
});

export const getClientAccountOverview = async (req, res) => {
    try {
        const account = req.clientAccount;
        const clients = await getLinkedClientRecords(account);
        const historyQuery = getClientHistoryQuery(clients);
        const [appointments, payments, invoices] = clients.length
            ? await Promise.all([
                Appointment.find(historyQuery)
                    .select("clientId therapistId startTime endTime status")
                    .populate("therapistId", "name slug")
                    .sort({ startTime: -1 })
                    .lean(),
                Payment.find(historyQuery)
                    .select("appointmentId clientId therapistId amount status createdAt")
                    .populate("therapistId", "name slug")
                    .populate("appointmentId", "startTime endTime")
                    .sort({ createdAt: -1 })
                    .lean(),
                Invoice.find(historyQuery)
                    .select("invoiceNumber appointmentId amount totalAmount status invoiceDate")
                    .sort({ invoiceDate: -1 })
                    .lean()
            ])
            : [[], [], []];

        return res.status(200).json({
            account: accountResponse(account),
            clients: clients.map((record) => ({
                _id: record._id,
                name: record.name,
                status: record.status,
                archivedAt: record.archivedAt,
                therapist: record.therapistId
            })),
            appointments,
            payments,
            invoices
        });
    } catch (error) {
        console.error("Get client account overview error:", error);
        return res.status(500).json({
            message: "Could not load your account history."
        });
    }
};

export const downloadClientAccountInvoice = async (req, res) => {
    try {
        const clients = await getLinkedClientRecords(req.clientAccount);
        const invoice = await Invoice.findOne({
            _id: req.params.invoiceId,
            ...getClientHistoryQuery(clients)
        });

        if (!invoice) {
            return res.status(404).json({ message: "Invoice not found." });
        }

        let pdfPath = invoice.pdfPath;
        if (!pdfPath || !fs.existsSync(pdfPath)) {
            const [client, therapist, appointment] = await Promise.all([
                Client.findById(invoice.clientId),
                Therapist.findById(invoice.therapistId),
                Appointment.findById(invoice.appointmentId)
            ]);
            if (!client || !therapist || !appointment) {
                return res.status(404).json({
                    message: "Invoice details could not be loaded."
                });
            }

            pdfPath = await generateInvoicePDF(
                invoice,
                client,
                therapist,
                appointment
            );
            invoice.pdfPath = pdfPath;
            await invoice.save();
        }

        return res.download(
            path.resolve(pdfPath),
            `${invoice.invoiceNumber}.pdf`
        );
    } catch (error) {
        console.error("Download client account invoice error:", error);
        return res.status(500).json({ message: "Could not download invoice." });
    }
};

const getOwnedClientRecord = async (account, clientId) => {
    return Client.findOne({
        _id: clientId,
        accountId: account._id,
        $or: [
            { accountLinkConfirmed: true },
            { accountLinkedAt: { $type: "date" } }
        ]
    });
};

export const getClientConversations = async (req, res) => {
    try {
        const clients = await getLinkedClientRecords(req.clientAccount);
        const conversations = await Promise.all(clients.map(async (record) => {
            const historyQuery = getClientHistoryQuery([record]);
            const [lastMessage, unreadCount] = await Promise.all([
                ChatMessage.findOne(historyQuery)
                    .sort({ createdAt: -1 })
                    .lean(),
                ChatMessage.countDocuments({
                    ...historyQuery,
                    senderType: "therapist",
                    readAt: null
                })
            ]);

            return {
                clientId: record._id,
                therapist: record.therapistId,
                lastMessage,
                unreadCount
            };
        }));

        return res.status(200).json(conversations);
    } catch (error) {
        console.error("Get client conversations error:", error);
        return res.status(500).json({ message: "Could not load your conversations." });
    }
};

export const getClientConversationMessages = async (req, res) => {
    try {
        const clientRecord = await getOwnedClientRecord(
            req.clientAccount,
            req.params.clientId
        );
        if (!clientRecord) {
            return res.status(404).json({ message: "Conversation not found." });
        }

        const historyQuery = getClientHistoryQuery([clientRecord]);
        await ChatMessage.updateMany(
            {
                ...historyQuery,
                senderType: "therapist",
                readAt: null
            },
            { $set: { readAt: new Date() } }
        );

        const messages = await ChatMessage.find(historyQuery)
            .sort({ createdAt: -1 })
            .limit(200)
            .lean();

        return res.status(200).json(messages.reverse());
    } catch (error) {
        console.error("Get client conversation messages error:", error);
        return res.status(500).json({ message: "Could not load conversation messages." });
    }
};

export const sendClientMessage = async (req, res) => {
    try {
        const clientRecord = await getOwnedClientRecord(
            req.clientAccount,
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
            therapistId: clientRecord.therapistId,
            senderType: "client",
            senderId: req.clientAccount._id,
            body
        });

        return res.status(201).json(message);
    } catch (error) {
        console.error("Send client message error:", error);
        return res.status(500).json({ message: "Could not send your message." });
    }
};
