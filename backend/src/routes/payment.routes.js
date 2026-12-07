import express from "express"
import { createPaymentOrder, downloadClientInvoice, getSessionPrice, razorpayWebhook, verifyPayment } from "../controllers/payment.controller.js";


const router = express.Router();

router.post("/create-order", createPaymentOrder);
router.post("/verify-payment",verifyPayment);
router.post("/verify-webhook",razorpayWebhook);
router.get("/session-price", getSessionPrice);
router.get("/invoices/:downloadToken/download", downloadClientInvoice);

export default router;