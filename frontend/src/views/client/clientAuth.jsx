import { useContext, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import api from "../../api/axiosInstance";
import ClientNavbar from "../../components/clientNavbar";
import { ClientAuthContext } from "../../context/clientAuth";
import { useToast } from "../../context/toastContext";

export default function ClientAuth({ mode }) {
    const location = useLocation();
    const navigate = useNavigate();
    const { login } = useContext(ClientAuthContext);
    const { showToast } = useToast();
    const bookingEmail = location.state?.email || "";
    const [username, setUsername] = useState("");
    const [identifier, setIdentifier] = useState(bookingEmail);
    const [email, setEmail] = useState(bookingEmail);
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");
    const isRegister = mode === "register";

    const submit = async (event) => {
        event.preventDefault();
        setSubmitting(true);
        setError("");

        try {
            if (isRegister) {
                const response = await api.post("/client/account/register", {
                    username,
                    email,
                    password
                });
                login(response.data.token, response.data.account);
                showToast(response.data.message, "success", "Account created");
                navigate("/client/account");
                return;
            }

            const response = await api.post("/client/account/login", {
                identifier,
                password
            });
            login(response.data.token, response.data.account);
            showToast(response.data.message, "success", "Welcome back");
            navigate("/client/account");
        } catch (requestError) {
            const message =
                requestError.response?.data?.message ||
                "Could not complete this request.";
            setError(message);
        } finally {
            setSubmitting(false);
        }
    };

    const title = isRegister
            ? "Create your client account"
            : "Client sign in";

    return (
        <>
            <ClientNavbar />
            <main className="min-h-[80vh] bg-gray-50 px-4 py-10">
                <section className="mx-auto max-w-md rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                    <p className="text-sm text-gray-500">Unfazed client portal</p>
                    <h1 className="mt-1 text-2xl font-semibold text-gray-900">
                        {title}
                    </h1>
                    <p className="mt-2 text-sm leading-6 text-gray-600">
                        Sign in to manage your appointments, payments, invoices, and therapist chats.
                    </p>

                    <form onSubmit={submit} className="mt-6 space-y-4">
                        {isRegister && (
                            <label className="block text-sm font-medium text-gray-700">
                                Username
                                <input
                                    required
                                    minLength={3}
                                    maxLength={32}
                                    pattern="[A-Za-z0-9._-]{3,32}"
                                    autoComplete="username"
                                    value={username}
                                    onChange={(event) => setUsername(event.target.value)}
                                    className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2.5 font-normal"
                                />
                            </label>
                        )}
                        <label className="block text-sm font-medium text-gray-700">
                            {isRegister ? "Email" : "Username or email"}
                            <input
                                required
                                type={isRegister ? "email" : "text"}
                                autoComplete={isRegister ? "email" : "username"}
                                value={isRegister ? email : identifier}
                                onChange={(event) =>
                                    isRegister
                                        ? setEmail(event.target.value)
                                        : setIdentifier(event.target.value)
                                }
                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2.5 font-normal"
                            />
                        </label>
                        <label className="block text-sm font-medium text-gray-700">
                            Password
                            <input
                                required
                                type="password"
                                minLength={8}
                                autoComplete={isRegister ? "new-password" : "current-password"}
                                value={password}
                                onChange={(event) => setPassword(event.target.value)}
                                className="mt-1 w-full rounded-md border border-gray-300 px-3 py-2.5 font-normal"
                            />
                        </label>

                        {error && (
                            <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                                {error}
                            </p>
                        )}

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full rounded-md bg-gray-900 px-4 py-3 text-sm font-medium text-white hover:bg-gray-700 disabled:opacity-60"
                        >
                            {submitting
                                ? "Please wait..."
                                : isRegister
                                    ? "Create account"
                                    : "Sign in"}
                        </button>
                    </form>

                    <p className="mt-5 text-sm text-gray-600">
                        {isRegister ? "Already have an account?" : "New to Unfazed?"}{" "}
                        <Link
                            to={isRegister ? "/client/login" : "/client/register"}
                            className="font-medium text-indigo-700 underline"
                        >
                            {isRegister ? "Sign in" : "Create an account"}
                        </Link>
                    </p>
                </section>
            </main>
        </>
    );
}
