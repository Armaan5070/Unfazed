import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Navbar from "../../components/navbar";
import api from "../../api/axiosInstance";
import { useContext } from "react";
import { AuthContext } from "../../context/authContext.js";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
});

export default function Dashboard() {
    const { userData } = useContext(AuthContext);
    const [overview, setOverview] = useState(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadOverview = async () => {
            try {
                const response = await api.get("/therapist/analytics");
                setOverview(response.data);
            } catch (requestError) {
                setError(
                    requestError.response?.data?.message ||
                    "Could not load your practice overview."
                );
            }
        };

        loadOverview();
    }, []);

    const cards = overview
        ? [
            { label: "Active clients", value: overview.summary.activeClients },
            { label: "Sessions attended", value: overview.summary.sessionsAttended },
            { label: "Time devoted", value: `${overview.summary.hoursDevoted} hrs` },
            { label: "Net payments", value: currency.format(overview.summary.netRevenue) }
        ]
        : [];

    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-6xl">
                    <header className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <p className="text-sm text-gray-500">Your practice</p>
                            <h1 className="mt-1 text-3xl font-semibold text-gray-900">
                                Welcome{userData?.name ? `, ${userData.name}` : ""}
                            </h1>
                            <p className="mt-2 text-sm text-gray-600">
                                A quick view of your clients, sessions, and payments.
                            </p>
                        </div>
                        <Link
                            to="/therapist/profile"
                            className="inline-flex w-fit rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                        >
                            Edit profile
                        </Link>
                    </header>

                    <nav className="mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                        {[
                            { label: "Set availability", to: "/therapist/schedule" },
                            { label: "View clients", to: "/therapist/clients" },
                            { label: "Session notes", to: "/therapist/notes" },
                            { label: "Full analytics", to: "/therapist/analytics" },
                            { label: "Practice plans", to: "/therapist/plans" }
                        ].map((item) => (
                            <Link
                                key={item.to}
                                to={item.to}
                                className="rounded-lg bg-gray-900 px-4 py-3 text-center text-sm font-medium text-white transition hover:bg-gray-700"
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {error ? (
                        <p className="rounded-lg border border-red-200 bg-white p-5 text-sm text-red-700">
                            {error}
                        </p>
                    ) : !overview ? (
                        <p className="rounded-lg bg-white p-5 text-sm text-gray-500">
                            Loading your overview...
                        </p>
                    ) : (
                        <>
                            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                {cards.map((card) => (
                                    <article
                                        key={card.label}
                                        className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                                    >
                                        <p className="text-sm text-gray-500">
                                            {card.label}
                                        </p>
                                        <p className="mt-3 text-2xl font-semibold text-gray-900">
                                            {card.value}
                                        </p>
                                    </article>
                                ))}
                            </section>

                            <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                                <div className="mb-5 flex items-center justify-between gap-4">
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">
                                            Upcoming sessions
                                        </h2>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Your next confirmed appointments.
                                        </p>
                                    </div>
                                    <Link
                                        to="/therapist/analytics"
                                        className="text-sm font-medium text-gray-700 underline hover:text-black"
                                    >
                                        View analytics
                                    </Link>
                                </div>

                                {overview.upcomingAppointments.length === 0 ? (
                                    <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-500">
                                        No upcoming confirmed sessions.
                                    </p>
                                ) : (
                                    <div className="divide-y divide-gray-100">
                                        {overview.upcomingAppointments.map((appointment) => (
                                            <div
                                                key={appointment._id}
                                                className="flex flex-col justify-between gap-2 py-4 sm:flex-row sm:items-center"
                                            >
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {appointment.clientId?.name || "Client"}
                                                    </p>
                                                    <p className="mt-1 text-sm text-gray-500">
                                                        {new Date(
                                                            appointment.startTime
                                                        ).toLocaleString()}
                                                    </p>
                                                </div>
                                                <span className="w-fit rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
                                                    Confirmed
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </section>
                        </>
                    )}
                </div>
            </main>
        </>
    );
}
