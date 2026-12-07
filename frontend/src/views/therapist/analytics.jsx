import { useEffect, useState } from "react";
import Navbar from "../../components/navbar";
import api from "../../api/axiosInstance";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
});

export default function Analytics() {
    const [analytics, setAnalytics] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadAnalytics = async () => {
            try {
                const response = await api.get("/therapist/analytics");
                setAnalytics(response.data);
            } catch (requestError) {
                setError(
                    requestError.response?.data?.message ||
                    "Could not load analytics."
                );
            }
        };

        loadAnalytics();
    }, []);

    if (error) {
        return (
            <>
                <Navbar />
                <main className="min-h-screen bg-gray-50 p-6">
                    <p className="mx-auto max-w-6xl rounded-lg bg-white p-6 text-sm text-red-700">
                        {error}
                    </p>
                </main>
            </>
        );
    }

    if (!analytics) {
        return (
            <>
                <Navbar />
                <main className="min-h-screen bg-gray-50 p-6 text-sm text-gray-500">
                    Loading analytics...
                </main>
            </>
        );
    }

    const { summary, monthlyRevenue } = analytics;
    const maxRevenue = Math.max(
        ...monthlyRevenue.map((item) => item.revenue),
        1
    );
    const cards = [
        { label: "Net payments", value: currency.format(summary.netRevenue) },
        { label: "Sessions attended", value: summary.sessionsAttended },
        { label: "Clients attended", value: summary.clientsAttended },
        { label: "Time devoted", value: `${summary.hoursDevoted} hrs` },
        { label: "Active clients", value: summary.activeClients },
        { label: "Appointments", value: summary.totalAppointments }
    ];

    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-6xl">
                    <header className="mb-8">
                        <p className="text-sm text-gray-500">Practice overview</p>
                        <h1 className="mt-1 text-3xl font-semibold text-gray-900">
                            Analytics
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            All-time attendance and payment results, with revenue for the last six months.
                        </p>
                    </header>

                    <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {cards.map((card) => (
                            <article
                                key={card.label}
                                className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                            >
                                <p className="text-sm text-gray-500">{card.label}</p>
                                <p className="mt-3 text-2xl font-semibold text-gray-900">
                                    {card.value}
                                </p>
                            </article>
                        ))}
                    </section>

                    <section className="mt-6 grid gap-6 lg:grid-cols-3">
                        <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm lg:col-span-2">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Monthly net payments
                            </h2>
                            <div className="mt-6 grid h-56 grid-cols-6 items-end gap-3">
                                {monthlyRevenue.map((item) => {
                                    const height = item.revenue > 0
                                        ? Math.max(8, (item.revenue / maxRevenue) * 100)
                                        : 3;
                                    const monthLabel = new Date(
                                        `${item.month}-01T00:00:00Z`
                                    ).toLocaleDateString(undefined, {
                                        month: "short",
                                        timeZone: "UTC"
                                    });

                                    return (
                                        <div
                                            key={item.month}
                                            className="flex h-full flex-col items-center justify-end gap-2"
                                        >
                                            <span className="text-center text-xs text-gray-500">
                                                {currency.format(item.revenue)}
                                            </span>
                                            <div
                                                className="w-full rounded-t-md bg-indigo-600"
                                                style={{ height: `${height}%` }}
                                                title={`${monthLabel}: ${currency.format(item.revenue)}`}
                                            />
                                            <span className="text-xs text-gray-500">
                                                {monthLabel}
                                            </span>
                                        </div>
                                    );
                                })}
                            </div>
                        </article>

                        <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                            <h2 className="text-lg font-semibold text-gray-900">
                                Payment results
                            </h2>
                            <dl className="mt-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <dt className="text-sm text-gray-600">Successful</dt>
                                    <dd className="font-semibold text-green-700">
                                        {summary.successfulPayments}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-sm text-gray-600">Pending</dt>
                                    <dd className="font-semibold text-amber-700">
                                        {summary.pendingPayments}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-sm text-gray-600">Failed</dt>
                                    <dd className="font-semibold text-red-700">
                                        {summary.failedPayments}
                                    </dd>
                                </div>
                                <div className="flex items-center justify-between">
                                    <dt className="text-sm text-gray-600">Refunded</dt>
                                    <dd className="font-semibold text-gray-700">
                                        {summary.refundedPayments}
                                    </dd>
                                </div>
                            </dl>
                        </article>
                    </section>
                </div>
            </main>
        </>
    );
}
