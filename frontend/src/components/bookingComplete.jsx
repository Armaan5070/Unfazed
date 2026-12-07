import { Link, useLocation, useParams } from "react-router-dom";
import api from "../api/axiosInstance";

export default function BookingComplete() {
    const { downloadToken } = useParams();
    const { state } = useLocation();
    const invoiceUrl = api.getUri({
        url: `invoices/${encodeURIComponent(downloadToken)}/download`
    });

    return (
        <main className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-10 text-gray-900">
            <section className="w-full max-w-lg rounded-xl border border-gray-200 bg-white p-8 text-center shadow-sm">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-green-100 text-2xl text-green-700">
                    ✓
                </div>
                <h1 className="mt-5 text-2xl font-semibold">
                    Booking confirmed
                </h1>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                    Your payment was successful. Your invoice is ready to download.
                </p>
                {state?.invoiceNumber && (
                    <p className="mt-3 text-xs text-gray-500">
                        Invoice {state.invoiceNumber}
                    </p>
                )}
                <a
                    href={invoiceUrl}
                    className="mt-7 inline-flex rounded-md bg-black px-6 py-3 text-sm font-medium text-white transition hover:bg-gray-800"
                >
                    Download Invoice (PDF)
                </a>
                <p className="mt-6 text-sm text-gray-600">
                    Sign in before booking to have new appointments appear in your account. For bookings made before signing in, ask your therapist to link your client profile.
                </p>
                <div className="mt-3 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link
                        to="/client/login"
                        state={{ email: state?.email }}
                        className="inline-flex justify-center rounded-md bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-700"
                    >
                        Sign in to your client account
                    </Link>
                    <Link
                        to="/client/register"
                        state={{ email: state?.email }}
                        className="inline-flex justify-center rounded-md border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Create a client account
                    </Link>
                </div>
                <div>
                    <Link
                        to="/"
                        className="mt-5 inline-block text-sm text-gray-500 underline hover:text-gray-800"
                    >
                        Return to Unfazed
                    </Link>
                </div>
            </section>
        </main>
    );
}
