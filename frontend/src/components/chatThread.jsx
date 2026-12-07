import { useCallback, useEffect, useRef, useState } from "react";
import api from "../api/axiosInstance";

export default function ChatThread({
    clientRecordId,
    side,
    peerName
}) {
    const [messages, setMessages] = useState([]);
    const [body, setBody] = useState("");
    const [error, setError] = useState("");
    const [sending, setSending] = useState(false);
    const endOfMessagesRef = useRef(null);
    const messagePath = side === "therapist"
        ? `/therapist/clients/${clientRecordId}/messages`
        : `/client/account/conversations/${clientRecordId}/messages`;

    const loadMessages = useCallback(async () => {
        try {
            const response = await api.get(messagePath);
            setMessages((current) => {
                const unchanged = current.length === response.data.length &&
                    current.every((message, index) =>
                        message._id === response.data[index]?._id
                    );
                return unchanged ? current : response.data;
            });
            setError("");
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Could not load messages."
            );
        }
    }, [messagePath]);

    useEffect(() => {
        let isMounted = true;
        const refreshMessages = async () => {
            try {
                const response = await api.get(messagePath);
                if (isMounted) {
                    setMessages((current) => {
                        const unchanged = current.length === response.data.length &&
                            current.every((message, index) =>
                                message._id === response.data[index]?._id
                            );
                        return unchanged ? current : response.data;
                    });
                    setError("");
                }
            } catch (requestError) {
                if (isMounted) {
                    setError(
                        requestError.response?.data?.message ||
                        "Could not load messages."
                    );
                }
            }
        };

        refreshMessages();
        const interval = window.setInterval(refreshMessages, 3500);
        return () => {
            isMounted = false;
            window.clearInterval(interval);
        };
    }, [messagePath]);

    useEffect(() => {
        endOfMessagesRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    const sendMessage = async (event) => {
        event.preventDefault();
        const messageBody = body.trim();
        if (!messageBody || sending) return;

        try {
            setSending(true);
            const response = await api.post(messagePath, { body: messageBody });
            setMessages((current) => [
                ...current.filter((message) => message._id !== response.data._id),
                response.data
            ]);
            setBody("");
            setError("");
        } catch (requestError) {
            setError(
                requestError.response?.data?.message ||
                "Could not send this message."
            );
        } finally {
            setSending(false);
        }
    };

    return (
        <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
            <header className="border-b border-gray-100 px-5 py-4">
                <h2 className="font-semibold text-gray-900">
                    Chat with {peerName || "your therapist"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                    Messages are saved to this client record and remain available later.
                </p>
            </header>

            <div
                className="h-72 space-y-3 overflow-y-auto px-4 py-4"
                aria-live="polite"
                aria-label="Conversation messages"
            >
                {messages.length === 0 && !error && (
                    <p className="py-8 text-center text-sm text-gray-500">
                        No messages yet. Send a message to start the conversation.
                    </p>
                )}
                {messages.map((message) => {
                    const isOwnMessage = message.senderType === side;
                    return (
                        <div
                            key={message._id}
                            className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
                        >
                            <article className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${
                                isOwnMessage
                                    ? "rounded-br-sm bg-indigo-700 text-white"
                                    : "rounded-bl-sm bg-gray-100 text-gray-900"
                            }`}>
                                <p className="whitespace-pre-wrap break-words text-sm">
                                    {message.body}
                                </p>
                                <time className={`mt-1 block text-right text-[11px] ${
                                    isOwnMessage ? "text-indigo-100" : "text-gray-500"
                                }`}>
                                    {new Date(message.createdAt).toLocaleString()}
                                </time>
                            </article>
                        </div>
                    );
                })}
                <div ref={endOfMessagesRef} />
            </div>

            {error && (
                <p role="alert" className="mx-4 mb-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                    {error}
                    <button
                        type="button"
                        onClick={loadMessages}
                        className="ml-2 font-medium underline"
                    >
                        Retry
                    </button>
                </p>
            )}

            <form onSubmit={sendMessage} className="flex gap-2 border-t border-gray-100 p-4">
                <label htmlFor={`message-${clientRecordId}`} className="sr-only">
                    Write a message
                </label>
                <textarea
                    id={`message-${clientRecordId}`}
                    value={body}
                    onChange={(event) => setBody(event.target.value)}
                    maxLength={4000}
                    rows={2}
                    placeholder="Write a message..."
                    className="min-w-0 flex-1 resize-none rounded-md border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
                />
                <button
                    type="submit"
                    disabled={sending || !body.trim()}
                    className="self-end rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {sending ? "Sending..." : "Send"}
                </button>
            </form>
        </section>
    );
}
