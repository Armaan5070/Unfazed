import { useCallback, useEffect, useState } from "react";
import Navbar from "../../components/navbar";
import api from "../../api/axiosInstance";
import { useToast } from "../../context/toastContext";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
});

export default function Plans() {
    const { showToast } = useToast();
    const [planData, setPlanData] = useState(null);
    const [error, setError] = useState("");
    const [loadingPlan, setLoadingPlan] = useState(null);
    const [cancelling, setCancelling] = useState(false);

    const loadPlans = useCallback(async () => {
        try {
            const response = await api.get("/therapist/plans");
            setPlanData(response.data);
            setError("");
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Could not load subscription plans."
            );
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        api.get("/therapist/plans")
            .then((response) => {
                if (isMounted) {
                    setPlanData(response.data);
                    setError("");
                }
            })
            .catch((requestError) => {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Could not load subscription plans."
                    );
                }
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const handleSubscribe = async (plan) => {
        try {
            setLoadingPlan(plan.key);
            const response = await api.post("/therapist/subscriptions", {
                planKey: plan.key
            });
            const subscription = response.data;
            const checkout = new window.Razorpay({
                key: subscription.keyId,
                subscription_id: subscription.subscriptionId,
                name: "Unfazed",
                description: `${subscription.plan.name} therapist plan • monthly`,
                prefill: {
                    name: subscription.therapist.name,
                    email: subscription.therapist.email
                },
                handler: async (paymentResponse) => {
                    try {
                        const verification = await api.post(
                            "/therapist/subscriptions/verify",
                            {
                                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                                razorpay_subscription_id:
                                    paymentResponse.razorpay_subscription_id ||
                                    subscription.subscriptionId,
                                razorpay_signature: paymentResponse.razorpay_signature
                            }
                        );
                        showToast(
                            verification.data.message,
                            "success",
                            verification.data.status === "active"
                                ? "Plan active"
                                : "Activation pending"
                        );
                        await loadPlans();
                    } catch (verificationError) {
                        showToast(
                            verificationError.response?.data?.message ||
                            "Could not verify this subscription.",
                            "error",
                            "Payment verification failed"
                        );
                    }
                },
                modal: {
                    ondismiss: () => {
                        showToast(
                            "No plan change was made. You can try again whenever you are ready.",
                            "success",
                            "Checkout closed"
                        );
                    }
                },
                theme: {
                    color: "#111827"
                }
            });
            checkout.on("payment.failed", (paymentResponse) => {
                showToast(
                    paymentResponse.error?.description ||
                    "The subscription payment failed. Please try again.",
                    "error",
                    "Payment failed"
                );
            });
            checkout.open();
        } catch (requestError) {
            showToast(
                requestError.response?.data?.message ||
                "Could not start this plan.",
                "error",
                "Unable to start plan"
            );
        } finally {
            setLoadingPlan(null);
        }
    };

    const handleCancel = async () => {
        const subscriptionId = planData?.currentSubscription?.razorpaySubscriptionId;
        if (!subscriptionId) return;

        if (
            !window.confirm(
                "Cancel this plan at the end of the current billing period? Your plan stays active until then."
            )
        ) {
            return;
        }

        try {
            setCancelling(true);
            const response = await api.patch(
                `/therapist/subscriptions/${subscriptionId}/cancel`
            );
            showToast(response.data.message, "success", "Cancellation scheduled");
            await loadPlans();
        } catch (requestError) {
            showToast(
                requestError.response?.data?.message ||
                "Could not cancel this plan.",
                "error",
                "Cancellation failed"
            );
        } finally {
            setCancelling(false);
        }
    };

    const subscription = planData?.currentSubscription;
    const activeSubscription = subscription?.status === "active" &&
        (!subscription.currentEnd ||
            new Date(subscription.currentEnd) > new Date());
    const activationPending = ["authenticated", "pending"].includes(
        subscription?.status
    );

    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-6xl">
                    <header className="mb-8">
                        <p className="text-sm text-gray-500">Therapist account</p>
                        <h1 className="mt-1 text-3xl font-semibold text-gray-900">
                            Practice plans
                        </h1>
                        <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600">
                            Choose a monthly plan based on your active client caseload. Appointment charges paid by clients remain separate.
                        </p>
                    </header>

                    {error && (
                        <p className="mb-6 rounded-lg border border-red-200 bg-white p-4 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    {planData && (
                        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                                <div>
                                    <p className="text-sm text-gray-500">
                                        Current plan
                                    </p>
                                    <h2 className="mt-1 text-xl font-semibold text-gray-900">
                                        {planData.plans.find(
                                            (plan) => plan.key === planData.currentPlan
                                        )?.name || "Starter"}
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-600">
                                        {planData.activeClients} active clients
                                        {subscription?.status &&
                                            ` · Subscription ${subscription.status}`}
                                        {subscription?.currentEnd &&
                                            ` · Renews/ends ${new Date(
                                                subscription.currentEnd
                                            ).toLocaleDateString()}`}
                                        {subscription?.cancelAtCycleEnd &&
                                            " · Cancellation scheduled"}
                                    </p>
                                </div>
                                {activeSubscription &&
                                    !subscription.cancelAtCycleEnd && (
                                        <button
                                            type="button"
                                            onClick={handleCancel}
                                            disabled={cancelling}
                                            className="w-fit rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-60"
                                        >
                                            {cancelling
                                                ? "Cancelling..."
                                                : "Cancel at period end"}
                                        </button>
                                    )}
                                    {activationPending && (
                                        <p className="mb-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
                                            Your subscription payment is being confirmed. Plan access will update automatically when Razorpay confirms activation.
                                        </p>
                                    )}
                            </div>
                        </div>
                    )}

                    {!planData ? (
                        <p className="rounded-lg bg-white p-5 text-sm text-gray-500">
                            Loading plans...
                        </p>
                    ) : (
                        <>
                            <section className="grid gap-5 lg:grid-cols-3">
                                {planData.plans.map((plan) => {
                                    const isCurrent =
                                        plan.key === planData.currentPlan;
                                    const requiresActivePlanChange =
                                        activeSubscription && !isCurrent;

                                    return (
                                        <article
                                            key={plan.key}
                                            className={`flex flex-col rounded-xl border bg-white p-6 shadow-sm ${
                                                isCurrent
                                                    ? "border-indigo-500 ring-1 ring-indigo-500"
                                                    : "border-gray-200"
                                            }`}
                                        >
                                            <div className="flex items-start justify-between gap-3">
                                                <h2 className="text-xl font-semibold text-gray-900">
                                                    {plan.name}
                                                </h2>
                                                {isCurrent && (
                                                    <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                                                        Current
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-2 min-h-10 text-sm text-gray-600">
                                                {plan.description}
                                            </p>
                                            <p className="mt-5 text-3xl font-semibold text-gray-900">
                                                {plan.amount === 0
                                                    ? "Free"
                                                    : currency.format(plan.amount)}
                                                {plan.amount > 0 && (
                                                    <span className="ml-1 text-sm font-normal text-gray-500">
                                                        / month
                                                    </span>
                                                )}
                                            </p>
                                            <ul className="mt-6 flex-1 space-y-3">
                                                {plan.features.map((feature) => (
                                                    <li
                                                        key={feature}
                                                        className="flex gap-2 text-sm text-gray-700"
                                                    >
                                                        <span className="text-green-700" aria-hidden="true">
                                                            ✓
                                                        </span>
                                                        {feature}
                                                    </li>
                                                ))}
                                            </ul>
                                            {plan.amount > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleSubscribe(plan)}
                                                    disabled={
                                                        Boolean(loadingPlan) ||
                                                        isCurrent ||
                                                        requiresActivePlanChange ||
                                                        activationPending
                                                    }
                                                    className="mt-7 rounded-md bg-gray-900 px-4 py-3 text-sm font-medium text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:bg-gray-300"
                                                >
                                                    {loadingPlan === plan.key
                                                        ? "Starting checkout..."
                                                        : isCurrent
                                                            ? "Current plan"
                                                            : requiresActivePlanChange
                                                                ? "Cancel current plan first"
                                                                : activationPending
                                                                    ? "Activation pending"
                                                                : "Choose plan"}
                                                </button>
                                            )}
                                        </article>
                                    );
                                })}
                            </section>
                            <p className="mt-5 text-xs leading-5 text-gray-500">
                                Paid plans renew monthly through Razorpay. You can cancel at the end of your billing period. Your current client-session pricing is not changed by this plan.
                            </p>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
