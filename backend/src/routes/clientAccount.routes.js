import express from "express";
import {
    getClientAccountOverview,
    getClientConversationMessages,
    getClientConversations,
    downloadClientAccountInvoice,
    loginClientAccount,
    registerClientAccount,
    sendClientMessage
} from "../controllers/clientAccount.controller.js";
import { clientAuthMiddleware } from "../middlewares/clientAuth.middleware.js";

const router = express.Router();

router.post("/register", registerClientAccount);
router.post("/login", loginClientAccount);
router.get("/me", clientAuthMiddleware, getClientAccountOverview);
router.get(
    "/invoices/:invoiceId/download",
    clientAuthMiddleware,
    downloadClientAccountInvoice
);
router.get("/conversations", clientAuthMiddleware, getClientConversations);
router.get(
    "/conversations/:clientId/messages",
    clientAuthMiddleware,
    getClientConversationMessages
);
router.post(
    "/conversations/:clientId/messages",
    clientAuthMiddleware,
    sendClientMessage
);

export default router;
