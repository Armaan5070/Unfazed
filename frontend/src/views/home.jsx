import Navbar from "../components/navbar";
import { Link } from "react-router-dom";

export default function Home(){
    return (
        <>
           <Navbar/>
           <main className="min-h-[calc(100vh-80px)] bg-gray-50 px-6 py-16">
                <div className="mx-auto max-w-5xl rounded-2xl border border-gray-200 bg-white px-8 py-14 shadow-sm sm:px-14">
                    <p className="text-sm font-medium uppercase tracking-[0.2em] text-indigo-700">
                        Unfazed • Therapy and wellness
                    </p>
                    <h1 className="mt-5 max-w-3xl text-4xl font-semibold leading-tight text-gray-900 sm:text-5xl">
                        A calmer way to manage your therapy practice.
                    </h1>
                    <p className="mt-5 max-w-2xl text-base leading-7 text-gray-600">
                        Manage your availability, appointments, client notes, and payments from one clear workspace.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            to="/login"
                            className="rounded-md bg-gray-900 px-5 py-3 text-sm font-medium text-white hover:bg-gray-700"
                        >
                            Sign in to your dashboard
                        </Link>
                        <Link
                            to="/register"
                            className="rounded-md border border-gray-300 px-5 py-3 text-sm font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Create a therapist account
                        </Link>
                        <Link
                            to="/client/login"
                            className="rounded-md border border-indigo-200 px-5 py-3 text-sm font-medium text-indigo-700 hover:bg-indigo-50"
                        >
                            Client sign in
                        </Link>
                    </div>
                </div>
           </main>
        </>
    )
}