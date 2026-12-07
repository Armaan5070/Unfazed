import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

const ToastContext = createContext();

export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null);
    const timeoutRef = useRef(null);

    const showToast = useCallback((message, type = "success", title) => {
        clearTimeout(timeoutRef.current);
        setToast({
            message,
            type,
            title: title || (type === "error" ? "Action failed" : "Done")
        });

        timeoutRef.current = setTimeout(() => {
            setToast(null);
        }, 4000);
    }, []);

    useEffect(() => () => clearTimeout(timeoutRef.current), []);

    return (
        <ToastContext.Provider value={{ showToast }}>
            {children}

            {toast && (
                <div
                    className="fixed right-5 top-5 z-50"
                    role="status"
                    aria-live="polite"
                    aria-atomic="true"
                >
                    <div
                        className={`flex min-w-[300px] max-w-sm items-start gap-3 rounded-lg border bg-white px-4 py-3 shadow-lg ${
                            toast.type === "error" ? "border-red-200" : "border-green-200"
                        }`}
                    >
                        <span
                            className={`mt-0.5 flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                                toast.type === "error"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-green-100 text-green-700"
                            }`}
                            aria-hidden="true"
                        >
                            {toast.type === "error" ? "!" : "✓"}
                        </span>
                        <div className="min-w-0 flex-1">
                            <p className="text-sm font-semibold text-gray-900">
                                {toast.title}
                            </p>
                            <p className="mt-0.5 text-sm text-gray-600">
                                {toast.message}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => {
                                clearTimeout(timeoutRef.current);
                                setToast(null);
                            }}
                            className="rounded px-1 text-lg leading-none text-gray-400 hover:text-gray-700"
                            aria-label="Dismiss notification"
                        >
                            ×
                            </button>
                    </div>
                </div>
            )}
        </ToastContext.Provider>
    );
}

export function useToast() {
    return useContext(ToastContext);
}