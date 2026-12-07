import razorpay from "../config/razorpay.js";
import Appointment from "../models/booking.js";
import Payment from "../models/payment.js";
import Therapist from "../models/Therapist.js";
import Client from "../models/client.js";
import { generateInvoicePDF } from "../services/invoiceservice.js";
import Invoice from "../models/invoice.js";
import crypto from "crypto";
import SESSION_PRICE from "../config/session-price.js";
import fs from "fs";
import path from "path";
import TherapistSubscription from "../models/therapistSubscription.js";

const ensurePaidInvoice = async (payment) => {
    const appointment = await Appointment.findById(payment.appointmentId);

    if (!appointment) {
        throw new Error("Appointment not found for successful payment.");
    }

    appointment.status = "confirmed";
    await appointment.save();

    let invoice = await Invoice.findOne({ paymentId: payment._id });

    if (!invoice) {
        try {
            invoice = await Invoice.create({
                invoiceNumber: `INV-${Date.now()}-${crypto.randomBytes(3).toString("hex")}`,
                downloadToken: crypto.randomBytes(32).toString("hex"),
                paymentId: payment._id,
                appointmentId: payment.appointmentId,
                clientId: payment.clientId,
                therapistId: payment.therapistId,
                amount: payment.amount,
                platformFee: payment.platformFee,
                netAmount: payment.netAmount,
                taxAmount: 0,
                totalAmount: payment.amount,
                transactionId: payment.gatewayTransactionId,
                status: "paid"
            });
        } catch (error) {
            if (error.code !== 11000) {
                throw error;
            }

            invoice = await Invoice.findOne({ paymentId: payment._id });

            if (!invoice) {
                throw error;
            }
        }
    } else if (!invoice.downloadToken) {
        invoice.downloadToken = crypto.randomBytes(32).toString("hex");
    }

    if (!invoice.pdfPath || !fs.existsSync(invoice.pdfPath)) {
        const [client, therapist] = await Promise.all([
            Client.findById(invoice.clientId),
            Therapist.findById(invoice.therapistId)
        ]);

        if (!client || !therapist) {
            throw new Error("Client or therapist not found for invoice.");
        }

        invoice.pdfPath = await generateInvoicePDF(
            invoice,
            client,
            therapist,
            appointment
        );
    }

    await invoice.save();
    return invoice;
};

const syncTherapistSubscriptionFromWebhook = async (event) => {
    const subscriptionEntity = event.payload?.subscription?.entity;
    if (!subscriptionEntity?.id) return;

    const subscription = await TherapistSubscription.findOne({
        razorpaySubscriptionId: subscriptionEntity.id
    });
    if (!subscription) return;

    const statusByEvent = {
        "subscription.authenticated": "authenticated",
        "subscription.activated": "active",
        "subscription.charged": "active",
        "subscription.pending": "pending",
        "subscription.halted": "halted",
        "subscription.paused": "paused",
        "subscription.resumed": "active",
        "subscription.cancelled": "cancelled",
        "subscription.completed": "completed"
    };

    subscription.status =
        statusByEvent[event.event] || subscriptionEntity.status;
    if (subscriptionEntity.current_start) {
        subscription.currentStart = new Date(
            subscriptionEntity.current_start * 1000
        );
    }
    if (subscriptionEntity.current_end) {
        subscription.currentEnd = new Date(
            subscriptionEntity.current_end * 1000
        );
    }
    subscription.cancelAtCycleEnd = Boolean(
        subscriptionEntity.has_scheduled_changes
    );
    await subscription.save();
};

export const createPaymentOrder = async (req, res) => {
    try {
        const { appointmentId } = req.body;

        if (!appointmentId) {
            return res.status(400).json({
                message: "Appointment ID is required."
            });
        }

        const appointment = await Appointment.findById(appointmentId);

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found."
            });
        }

        if (appointment.status !== "pending") {
            return res.status(409).json({
                message: "This appointment is not awaiting payment."
            });
        }

        const amount = SESSION_PRICE;

        const order = await razorpay.orders.create({
            amount: amount * 100,
            currency: "INR",
            receipt: `appointment_${appointment._id}`
        });

        const payment = await Payment.create({
            appointmentId: appointment._id,
            clientId: appointment.clientId,
            therapistId: appointment.therapistId,

            orderId: order.id,

            amount: amount,

            status: "created"
        });

        return res.status(201).json({
            message: "Payment order created.",
            orderId: order.id,
            amount: amount,
            currency: "INR",
            paymentId: payment._id
        });

    } catch (error) {
        console.error("Create payment order error:", error);

        return res.status(500).json({
            message: "Could not create payment order."
        });
    }
};

export const getSessionPrice = (_req, res) => {
    return res.status(200).json({
        amount: SESSION_PRICE,
        currency: "INR"
    });
};

export const verifyPayment = async (req, res) => {
    try {
        const {
            razorpay_order_id,
            razorpay_payment_id,
            razorpay_signature
        } = req.body;

        if (
            !razorpay_order_id ||
            !razorpay_payment_id ||
            !razorpay_signature
        ) {
            return res.status(400).json({
                message: "Payment verification data is missing."
            });
        }

        const generatedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(
                razorpay_order_id + "|" + razorpay_payment_id
            )
            .digest("hex");

        if (generatedSignature !== razorpay_signature) {
            return res.status(400).json({
                message: "Payment verification failed."
            });
        }

        const payment = await Payment.findOne({
            orderId: razorpay_order_id
        });

        if (!payment) {
            return res.status(404).json({
                message: "Payment record not found."
            });
        }

        if (
            payment.gatewayTransactionId &&
            payment.gatewayTransactionId !== razorpay_payment_id
        ) {
            return res.status(409).json({
                message: "This order has already been paid with a different transaction."
            });
        }

        payment.gatewayTransactionId = razorpay_payment_id;
        payment.status = "successful";

        await payment.save();

        const invoice = await ensurePaidInvoice(payment);

        return res.status(200).json({
            message: "Payment verified successfully.",
            invoiceDownloadToken: invoice.downloadToken,
            invoiceNumber: invoice.invoiceNumber
        });

    } catch (error) {
        console.error("Verify payment error:", error);

        return res.status(500).json({
            message: "Could not verify payment."
        });
    }
};

export const razorpayWebhook = async (req, res) => {
    try {
        const webhookSignature =
            req.headers["x-razorpay-signature"];

        if (!webhookSignature) {
            return res.status(400).json({
                message: "Webhook signature missing."
            });
        }

        const generatedSignature = crypto
            .createHmac(
                "sha256",
                process.env.RAZORPAY_WEBHOOK_SECRET
            )
            .update(req.body)
            .digest("hex");

        if (generatedSignature !== webhookSignature) {
            return res.status(400).json({
                message: "Invalid webhook signature."
            });
        }

        const event = JSON.parse(req.body.toString());

        console.log("Razorpay webhook event:", event.event);

        if (
            event.event === "payment.captured" &&
            !event.payload.payment.entity.subscription_id
        ) {
            const paymentEntity = event.payload.payment.entity;
            const payment = await Payment.findOne({
                orderId: paymentEntity.order_id
            });

            if (!payment) {
                return res.status(404).json({
                    message: "Payment record not found."
                });
            }

            payment.gatewayTransactionId = paymentEntity.id;
            payment.status = "successful";
            await payment.save();

            const invoice = await ensurePaidInvoice(payment);
            console.log("Invoice ready:", invoice.invoiceNumber);
        } else if (event.event.startsWith("subscription.")) {
            await syncTherapistSubscriptionFromWebhook(event);
        }

        return res.status(200).json({
            message: "Webhook processed successfully."
        });

    } catch (error) {
        console.error("Webhook error:", error);

        return res.status(500).json({
            message: "Webhook processing failed."
        });
    }
};

export const downloadInvoice = async (req, res) => {
    try {
        const therapistId = req.user.userId;
        const invoice = await Invoice.findOne({
            _id: req.params.invoiceId,
            therapistId
        });

        if (!invoice) {
            return res.status(404).json({
                message: "Invoice not found."
            });
        }

        let pdfPath = invoice.pdfPath;

        if (!pdfPath || !fs.existsSync(pdfPath)) {
            const client = await Client.findById(invoice.clientId);
            const therapist = await Therapist.findById(invoice.therapistId);
            const appointment = await Appointment.findById(invoice.appointmentId);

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

        const absolutePath = path.resolve(pdfPath);
        const safeFileName = `${invoice.invoiceNumber}.pdf`;

        return res.download(absolutePath, safeFileName);
    } catch (error) {
        console.error("Download invoice error:", error);

        return res.status(500).json({
            message: "Could not download invoice."
        });
    }
};

export const downloadClientInvoice = async (req, res) => {
    try {
        const invoice = await Invoice.findOne({
            downloadToken: req.params.downloadToken
        });

        if (!invoice) {
            return res.status(404).json({
                message: "Invoice not found."
            });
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
        console.error("Client invoice download error:", error);

        return res.status(500).json({
            message: "Could not download invoice."
        });
    }
};