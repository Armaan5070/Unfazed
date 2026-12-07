import jwt from "jsonwebtoken";
import ClientAccount from "../models/clientAccount.js";

const authenticateClient = async (req, res, next, required) => {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
        ? authHeader.slice(7)
        : "";
    if (!token) {
        if (authHeader) {
            return res.status(401).json({
                message: "Client sign-in is invalid or expired."
            });
        }
        return required
            ? res.status(401).json({ message: "Client sign-in is required." })
            : next();
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    } catch (error) {
        return res.status(401).json({ message: "Client sign-in is invalid or expired." });
    }

    if (decoded.role !== "client" || !decoded.userId) {
        return res.status(403).json({ message: "Client access required." });
    }

    try {
        const account = await ClientAccount.findById(decoded.userId);
        if (!account) {
            return res.status(401).json({ message: "Client account was not found." });
        }

        req.clientAccount = account;
        return next();
    } catch (error) {
        console.error("Load authenticated client account error:", error);
        return res.status(500).json({ message: "Could not verify client account." });
    }
};

export const clientAuthMiddleware = (req, res, next) =>
    authenticateClient(req, res, next, true);

export const optionalClientAuthMiddleware = (req, res, next) =>
    authenticateClient(req, res, next, false);
