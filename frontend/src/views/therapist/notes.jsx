import { useEffect, useMemo, useState } from "react";
import Navbar from "../../components/navbar";
import api from "../../api/axiosInstance";

export default function Notes() {
    const [notes, setNotes] = useState([]);
    const [search, setSearch] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadNotes = async () => {
            try {
                const response = await api.get("/therapist/notes");
                setNotes(response.data);
            } catch (requestError) {
                setError(
                    requestError.response?.data?.message ||
                    "Could not load session notes."
                );
            } finally {
                setLoading(false);
            }
        };

        loadNotes();
    }, []);

    const filteredNotes = useMemo(() => {
        const query = search.trim().toLowerCase();
        if (!query) return notes;

        return notes.filter((session) =>
            [
                session.clientId?.name,
                session.clientId?.email,
                session.notes,
                session.progress,
                session.currentConcerns
            ].some((value) => value?.toLowerCase().includes(query))
        );
    }, [notes, search]);

    return (
        <>
            <Navbar />
            <main className="min-h-screen bg-gray-50 p-6">
                <div className="mx-auto max-w-5xl">
                    <header className="mb-6">
                        <p className="text-sm text-gray-500">Clinical records</p>
                        <h1 className="mt-1 text-3xl font-semibold text-gray-900">
                            Session notes
                        </h1>
                        <p className="mt-2 text-sm text-gray-600">
                            Notes recorded from client sessions, newest first.
                        </p>
                    </header>

                    <label className="mb-6 block">
                        <span className="sr-only">Search session notes</span>
                        <input
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="Search by client or note content"
                            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm outline-none focus:border-black sm:max-w-md"
                        />
                    </label>

                    {loading ? (
                        <p className="rounded-lg bg-white p-6 text-sm text-gray-500">
                            Loading session notes...
                        </p>
                    ) : error ? (
                        <p className="rounded-lg bg-white p-6 text-sm text-red-700">
                            {error}
                        </p>
                    ) : filteredNotes.length === 0 ? (
                        <div className="rounded-xl border border-gray-200 bg-white p-8 text-center">
                            <h2 className="font-semibold text-gray-900">
                                {search ? "No matching notes" : "No session notes yet"}
                            </h2>
                            <p className="mt-2 text-sm text-gray-500">
                                Add notes from a client’s appointment history to see them here.
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredNotes.map((session) => (
                                <article
                                    key={session._id}
                                    className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                                >
                                    <header className="mb-5 flex flex-col justify-between gap-2 border-b border-gray-100 pb-4 sm:flex-row sm:items-start">
                                        <div>
                                            <h2 className="font-semibold text-gray-900">
                                                {session.clientId?.name || "Client"}
                                            </h2>
                                            <p className="mt-1 text-sm text-gray-500">
                                                {session.clientId?.email || ""}
                                            </p>
                                        </div>
                                        <time className="text-sm text-gray-500">
                                            {session.appointmentId?.startTime
                                                ? new Date(
                                                    session.appointmentId.startTime
                                                ).toLocaleString()
                                                : new Date(
                                                    session.createdAt
                                                ).toLocaleDateString()}
                                        </time>
                                    </header>

                                    <div className="space-y-4">
                                        <section>
                                            <h3 className="text-sm font-medium text-gray-700">
                                                Session notes
                                            </h3>
                                            <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                                                {session.notes}
                                            </p>
                                        </section>
                                        {session.progress && (
                                            <section>
                                                <h3 className="text-sm font-medium text-gray-700">
                                                    Progress
                                                </h3>
                                                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                                                    {session.progress}
                                                </p>
                                            </section>
                                        )}
                                        {session.currentConcerns && (
                                            <section>
                                                <h3 className="text-sm font-medium text-gray-700">
                                                    Current concerns
                                                </h3>
                                                <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                                                    {session.currentConcerns}
                                                </p>
                                            </section>
                                        )}
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </main>
        </>
    );
}
