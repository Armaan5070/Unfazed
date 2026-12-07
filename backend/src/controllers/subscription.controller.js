import crypto from "crypto";
import Therapist from "../models/Therapist.js";
import Client from "../models/client.js";
import RazorpayPlan from "../models/razorpayPlan.js";
import TherapistSubscription from "../models/therapistSubscription.js";
import razorpay from "../config/razorpay.js";
import therapistPlans from "../config/therapist-plans.js";

const toDate = (timestamp) => (
    timestamp ? new Date(timestamp * 1000) : null
);

const getRazorpayMode = () => {
    const keyId = process.env.RAZORPAY_KEY_ID || "";
    if (keyId.startsWith("rzp_test_")) return "test";
    if (keyId.startsWith("rzp_live_")) return "live";
    throw new Error("Razorpay key ID must use the rzp_test_ or rzp_live_ prefix.");
};

const getRazorpayErrorMessage = (error, mode) => {
    const description = error.error?.description || error.message || "";
    if (/subscription.{0,40}(not enabled|not available)|(?:not enabled|not available).{0,40}(subscription|feature)|feature.{0,40}(not enabled|not available)/i.test(description)) {
        return `Razorpay Subscriptions is not enabled for this account in ${mode} mode. Enable it in the Razorpay Dashboard for the same mode as your API keys.`;
    }
    if (/plan.{0,40}(not found|does not exist|not valid|invalid)|invalid.{0,20}plan/i.test(description)) {
        return `Razorpay could not find this plan in ${mode} mode. The plan and API keys must belong to the same Razorpay mode.`;
    }
    return description || "Could not start this subscription.";
};

const ensureRazorpayPlan = async (plan, mode) => {
    const key = `${mode}:${plan.key}`;
    let savedPlan = await RazorpayPlan.findOne({ key });
    if (savedPlan) return savedPlan;

    try {
        const razorpayPlan = await razorpay.plans.create({
            period: "monthly",
            interval: 1,
            item: {
                name: `Unfazed ${plan.name}`,
                amount: plan.amount * 100,
                currency: "INR",
                description: `Unfazed ${plan.name} therapist plan`
            },
            notes: {
                planKey: plan.key,
                mode
            }
        });

        savedPlan = await RazorpayPlan.create({
            key,
            razorpayPlanId: razorpayPlan.id
        });
        return savedPlan;
    } catch (error) {
        if (error.code !== 11000) throw error;

        savedPlan = await RazorpayPlan.findOne({ key });
        if (!savedPlan) throw error;
        return savedPlan;
    }
};

const syncSubscription = (savedSubscription, razorpaySubscription) => {
    savedSubscription.status = razorpaySubscription.status;
    savedSubscription.currentStart = toDate(razorpaySubscription.current_start);
    savedSubscription.currentEnd = toDate(razorpaySubscription.current_end);
    savedSubscription.cancelAtCycleEnd =
        Boolean(razorpaySubscription.has_scheduled_changes);
    return savedSubscription;
};

export const getTherapistPlanDetails = async (req, res) => {
    try {
        const therapistId = req.user.userId;
        const mode = getRazorpayMode();
        const [latestSubscription, activeClients] = await Promise.all([
            TherapistSubscription.findOne({ therapistId, razorpayMode: mode })
                .sort({ createdAt: -1 })
                .lean(),
            Client.countDocuments({
                therapistId,
                archivedAt: null,
                status: { $in: ["new", "active"] }
            })
        ]);

        const latestPlan = latestSubscription &&
            therapistPlans.find((plan) => plan.key === latestSubscription.planKey);
        const hasActivePlan = latestSubscription?.status === "active" &&
            (!latestSubscription.currentEnd ||
                latestSubscription.currentEnd > new Date());
        const currentPlan = hasActivePlan
            ? latestPlan
            : therapistPlans.find((plan) => plan.key === "starter");

        return res.status(200).json({
            plans: therapistPlans,
            currentPlan: currentPlan.key,
            activeClients,
            currentSubscription: latestSubscription
                ? {
                    planKey: latestSubscription.planKey,
                    razorpaySubscriptionId:
                        latestSubscription.razorpaySubscriptionId,
                    status: latestSubscription.status,
                    currentEnd: latestSubscription.currentEnd,
                    cancelAtCycleEnd: latestSubscription.cancelAtCycleEnd
                }
                : null
        });
    } catch (error) {
        console.error("Get therapist plans error:", error);

        return res.status(500).json({
            message: "Could not load therapist plans."
        });
    }
};

export const createTherapistSubscription = async (req, res) => {
    try {
        const therapistId = req.user.userId;
        const mode = getRazorpayMode();
        const { planKey } = req.body;
        const plan = therapistPlans.find((item) => item.key === planKey);

        if (!plan || plan.key === "starter") {
            return res.status(400).json({
                message: "Choose a paid therapist plan."
            });
        }

        const latestSubscription = await TherapistSubscription.findOne({
            therapistId,
            razorpayMode: mode
        }).sort({ createdAt: -1 });

        if (latestSubscription) {
            const activeOrPending = [
                "active",
                "authenticated",
                "pending"
            ].includes(latestSubscription.status) &&
                (
                    latestSubscription.status !== "active" ||
                    !latestSubscription.currentEnd ||
                    latestSubscription.currentEnd > new Date()
                );

            if (activeOrPending) {
                return res.status(409).json({
                    message: "Manage or cancel your current subscription before choosing another plan."
                });
            }

            if (["created", "halted", "paused"].includes(latestSubscription.status)) {
                const remote = await razorpay.subscriptions.fetch(
                    latestSubscription.razorpaySubscriptionId
                );
                if (!["cancelled", "completed", "expired"].includes(remote.status)) {
                    await razorpay.subscriptions.cancel(remote.id);
                }
                latestSubscription.status = "cancelled";
                await latestSubscription.save();
            }
        }

        const [therapist, razorpayPlan] = await Promise.all([
            Therapist.findById(therapistId).select("name email"),
            ensureRazorpayPlan(plan, mode)
        ]);

        if (!therapist) {
            return res.status(404).json({
                message: "Therapist account not found."
            });
        }

        const subscription = await razorpay.subscriptions.create({
            plan_id: razorpayPlan.razorpayPlanId,
            total_count: 1200,
            quantity: 1,
            customer_notify: 1,
            notes: {
                therapistId: therapistId.toString(),
                planKey: plan.key
            }
        });

        const savedSubscription = await TherapistSubscription.create({
            therapistId,
            planKey: plan.key,
            razorpayMode: mode,
            razorpayPlanId: razorpayPlan.razorpayPlanId,
            razorpaySubscriptionId: subscription.id,
            status: subscription.status,
            currentStart: toDate(subscription.current_start),
            currentEnd: toDate(subscription.current_end)
        });

        return res.status(201).json({
            subscriptionId: savedSubscription.razorpaySubscriptionId,
            keyId: process.env.RAZORPAY_KEY_ID,
            plan: {
                key: plan.key,
                name: plan.name,
                amount: plan.amount
            },
            therapist: {
                name: therapist.name,
                email: therapist.email
            }
        });
    } catch (error) {
        console.error("Create therapist subscription error:", error);

        return res.status(500).json({
            message: getRazorpayErrorMessage(
                error,
                process.env.RAZORPAY_KEY_ID?.startsWith("rzp_test_")
                    ? "test"
                    : "live"
            )
        });
    }
};

export const verifyTherapistSubscription = async (req, res) => {
    try {
        const {
            razorpay_payment_id: paymentId,
            razorpay_subscription_id: subscriptionId,
            razorpay_signature: signature
        } = req.body;

        if (!paymentId || !subscriptionId || !signature) {
            return res.status(400).json({
                message: "Subscription payment verification details are missing."
            });
        }

        const subscription = await TherapistSubscription.findOne({
            therapistId: req.user.userId,
            razorpayMode: getRazorpayMode(),
            razorpaySubscriptionId: subscriptionId
        });

        if (!subscription) {
            return res.status(404).json({
                message: "Subscription record not found."
            });
        }

        const expectedSignature = crypto
            .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
            .update(`${subscriptionId}|${paymentId}`)
            .digest("hex");
        const expectedBuffer = Buffer.from(expectedSignature);
        const receivedBuffer = Buffer.from(signature);

        if (
            expectedBuffer.length !== receivedBuffer.length ||
            !crypto.timingSafeEqual(expectedBuffer, receivedBuffer)
        ) {
            return res.status(400).json({
                message: "Subscription payment verification failed."
            });
        }

        const remoteSubscription = await razorpay.subscriptions.fetch(subscriptionId);
        syncSubscription(subscription, remoteSubscription);
        subscription.lastPaymentId = paymentId;
        await subscription.save();

        return res.status(200).json({
            message: remoteSubscription.status === "active"
                ? "Your therapist plan is active."
                : "Payment received. Your plan activation is being confirmed.",
            status: subscription.status
        });
    } catch (error) {
        console.error("Verify therapist subscription error:", error);

        return res.status(500).json({
            message: "Could not verify this subscription."
        });
    }
};

export const cancelTherapistSubscription = async (req, res) => {
    try {
        const subscription = await TherapistSubscription.findOne({
            therapistId: req.user.userId,
            razorpayMode: getRazorpayMode(),
            razorpaySubscriptionId: req.params.subscriptionId
        });

        if (!subscription) {
            return res.status(404).json({
                message: "Subscription not found."
            });
        }

        if (subscription.status !== "active") {
            return res.status(409).json({
                message: "Only an active subscription can be cancelled."
            });
        }

        if (subscription.cancelAtCycleEnd) {
            return res.status(409).json({
                message: "This subscription is already set to cancel."
            });
        }

        const remoteSubscription = await razorpay.subscriptions.cancel(
            subscription.razorpaySubscriptionId,
            true
        );
        syncSubscription(subscription, remoteSubscription);
        subscription.cancelAtCycleEnd = true;
        await subscription.save();

        return res.status(200).json({
            message: "Your plan will remain active until the current billing period ends.",
            currentEnd: subscription.currentEnd
        });
    } catch (error) {
        console.error("Cancel therapist subscription error:", error);

        return res.status(500).json({
            message: "Could not cancel this subscription."
        });
    }
};
