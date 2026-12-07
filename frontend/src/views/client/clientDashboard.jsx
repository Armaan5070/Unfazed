import { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import ChatThread from "../../components/chatThread";
import ClientNavbar from "../../components/clientNavbar";
import { ClientAuthContext } from "../../context/clientAuth";
import { useToast } from "../../context/toastContext";

const currency = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
});

export default function ClientDashboard() {
    const { account, logout } = useContext(ClientAuthContext);
    const navigate = useNavigate();
    const { showToast } = useToast();
    const [overview, setOverview] = useState(null);
    const [conversations, setConversations] = useState([]);
    const [selectedClientId, setSelectedClientId] = useState("");
    const [error, setError] = useState("");
    const [downloadingInvoice, setDownloadingInvoice] = useState("");

    useEffect(() => {
        if (!localStorage.getItem("clientToken")) {
            navigate("/client/login", { replace: true });
            return;
        }

        let isMounted = true;
        Promise.all([
            api.get("/client/account/me"),
            api.get("/client/account/conversations")
        ])
            .then(([overviewResponse, conversationsResponse]) => {
                if (!isMounted) return;
                setOverview(overviewResponse.data);
                setConversations(conversationsResponse.data);
                setSelectedClientId((current) =>
                    current || conversationsResponse.data[0]?.clientId || ""
                );
            })
            .catch((requestError) => {
                if (!isMounted) return;
                const message =
                    requestError.response?.data?.message ||
                    "Could not load your client account.";
                setError(message);
                if (requestError.response?.status === 401) {
                    logout();
                    navigate("/client/login", { replace: true });
                }
            });

        return () => {
            isMounted = false;
        };
    }, [logout, navigate]);

    const downloadInvoice = async (invoice) => {
        try {
            setDownloadingInvoice(invoice._id);
            const response = await api.get(
                `/client/account/invoices/${invoice._id}/download`,
                { responseType: "blob" }
            );
            const downloadUrl = window.URL.createObjectURL(
                new Blob([response.data], { type: "application/pdf" })
            );
            const link = document.createElement("a");
            link.href = downloadUrl;
            link.download = `${invoice.invoiceNumber}.pdf`;
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(downloadUrl);
        } catch (requestError) {
            showToast(
                requestError.response?.data?.message ||
                "Could not download this invoice.",
                "error",
                "Invoice download failed"
            );
        } finally {
            setDownloadingInvoice("");
        }
    };

    const selectedConversation = conversations.find(
        (conversation) => conversation.clientId === selectedClientId
    );

    return (
        <>
            <ClientNavbar />
            <main className="min-h-screen bg-gray-50 p-5 sm:p-8">
                <div className="mx-auto max-w-6xl">
                    <header className="mb-7">
                        <p className="text-sm text-gray-500">Your client account</p>
                        <h1 className="mt-1 text-3xl font-semibold text-gray-900">
                            {account?.name ? `Welcome, ${account.name}` : "My care"}
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            Your appointments, payments, invoices, and conversations in one place.
                        </p>
                    </header>

                    {error && (
                        <p role="alert" className="mb-5 rounded-lg border border-red-200 bg-white p-4 text-sm text-red-700">
                            {error}
                        </p>
                    )}
                    {!overview && !error ? (
                        <p className="rounded-lg bg-white p-6 text-sm text-gray-500">
                            Loading your care history...
                        </p>
                    ) : overview && (
                        <div className="space-y-6">
                            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                    <div>
                                        <h2 className="text-lg font-semibold text-gray-900">
                                            Therapists
                                        </h2>
                                        <p className="mt-1 text-sm text-gray-500">
                                            Signed-in bookings using your account email appear here automatically.
                                        </p>
                                    </div>
                                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-600">
                                        {overview.clients.length} care record{overview.clients.length === 1 ? "" : "s"}
                                    </span>
                                </div>
                                {overview.clients.length ? (
                                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                        {overview.clients.map((client) => (
                                            <article key={client._id} className="rounded-lg border border-gray-200 p-4">
                                                <h3 className="font-medium text-gray-900">
                                                    {client.therapist?.name || "Therapist"}
                                                </h3>
                                                <p className="mt-1 text-xs text-gray-500">
                                                    {client.archivedAt ? "Past care record" : "Client record"} · {client.status}
                                                </p>
                                                {client.therapist?.slug && (
                                                    <Link
                                                        to={`/${client.therapist.slug}`}
                                                        className="mt-3 inline-block text-sm font-medium text-indigo-700 underline"
                                                    >
                                                        View profile
                                                    </Link>
                                                )}
                                            </article>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="rounded-md bg-gray-50 p-4 text-sm text-gray-600">
                                        No therapy history is linked yet. For an existing or guest booking, ask your therapist to link your client record from its profile.
                                    </p>
                                )}
                            </section>

                            <section className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                <h2 className="mb-4 text-lg font-semibold text-gray-900">
                                    Appointments
                                </h2>
                                {overview.appointments.length ? (
                                    <div className="divide-y divide-gray-100">
                                        {overview.appointments.map((appointment) => (
                                            <article key={appointment._id} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                                                <div>
                                                    <p className="font-medium text-gray-900">
                                                        {appointment.therapistId?.name || "Therapist"}
                                                    </p>
                                                    <time className="text-sm text-gray-500">
                                                        {new Date(appointment.startTime).toLocaleString()}
                                                    </time>
                                                </div>
                                                <span className="w-fit rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                                                    {appointment.status}
                                                </span>
                                            </article>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="text-sm text-gray-500">No appointments yet.</p>
                                )}
                            </section>

                            <section className="grid gap-6 lg:grid-cols-2">
                                <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                    <h2 className="mb-4 text-lg font-semibold text-gray-900">
                                        Payments
                                    </h2>
                                    {overview.payments.length ? (
                                        <div className="space-y-3">
                                            {overview.payments.map((payment) => (
                                                <div key={payment._id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">
                                                            {payment.therapistId?.name || "Therapist"}
                                                        </p>
                                                        <p className="text-xs text-gray-500">
                                                            {new Date(payment.createdAt).toLocaleDateString()}
                                                        </p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-sm font-semibold text-gray-900">{currency.format(payment.amount)}</p>
                                                        <p className="text-xs capitalize text-gray-500">{payment.status}</p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-500">No payments yet.</p>
                                    )}
                                </article>

                                <article className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                                    <h2 className="mb-4 text-lg font-semibold text-gray-900">
                                        Invoices
                                    </h2>
                                    {overview.invoices.length ? (
                                        <div className="space-y-3">
                                            {overview.invoices.map((invoice) => (
                                                <div key={invoice._id} className="flex items-center justify-between gap-3 border-b border-gray-100 pb-3 last:border-0">
                                                    <div>
                                                        <p className="text-sm font-medium text-gray-900">{invoice.invoiceNumber}</p>
                                                        <p className="text-xs text-gray-500">
                                                            {new Date(invoice.invoiceDate).toLocaleDateString()} · {currency.format(invoice.totalAmount)}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => downloadInvoice(invoice)}
                                                        disabled={downloadingInvoice === invoice._id}
                                                        className="rounded-md border border-gray-300 px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                                                    >
                                                        {downloadingInvoice === invoice._id ? "Downloading..." : "Download"}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-gray-500">No invoices yet.</p>
                                    )}
                                </article>
                            </section>

                            <section className="space-y-4">
                                <header>
                                    <h2 className="text-lg font-semibold text-gray-900">
                                        Therapist chats
                                    </h2>
                                    <p className="mt-1 text-sm text-gray-500">
                                        Send a message during care or return to the conversation later.
                                    </p>
                                </header>
                                {conversations.length ? (
                                    <>
                                        <label className="block max-w-sm text-sm font-medium text-gray-700">
                                            Choose a therapist
                                            <select
                                                value={selectedClientId}
                                                onChange={(event) => setSelectedClientId(event.target.value)}
                                                className="mt-1 w-full rounded-md border border-gray-300 bg-white px-3 py-2.5"
                                            >
                                                {conversations.map((conversation) => (
                                                    <option key={conversation.clientId} value={conversation.clientId}>
                                                        {conversation.therapist?.name || "Therapist"}
                                                        {conversation.unreadCount ? ` (${conversation.unreadCount} new)` : ""}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                        {selectedConversation && (
                                            <ChatThread
                                                clientRecordId={selectedConversation.clientId}
                                                peerName={selectedConversation.therapist?.name}
                                                side="client"
                                            />
                                        )}
                                    </>
                                ) : (
                                    <p className="rounded-lg bg-white p-5 text-sm text-gray-500">
                                        Chats will appear here when you have a therapist care record.
                                    </p>
                                )}
                            </section>
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
