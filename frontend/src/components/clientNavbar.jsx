
import { useContext } from "react";
import { Link } from "react-router-dom";
import { ClientAuthContext } from "../context/clientAuth";

export default function ClientNavbar(){
    const { account, logout } = useContext(ClientAuthContext);

    return (
        <nav className="flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4 sm:px-8">
            <Link to="/" className="font-semibold tracking-wide text-gray-900">
                UNFAZED
            </Link>
            <div className="flex items-center gap-4 text-sm">
                {account ? (
                    <>
                        <Link to="/client/account" className="font-medium text-gray-700 hover:text-black">
                            My care
                        </Link>
                        <span className="hidden text-gray-500 sm:inline">
                            {account.name}
                        </span>
                        <button
                            type="button"
                            onClick={logout}
                            className="rounded-md border border-gray-300 px-3 py-2 font-medium text-gray-700 hover:bg-gray-50"
                        >
                            Sign out
                        </button>
                    </>
                ) : (
                    <Link
                        to="/client/login"
                        className="rounded-md border border-gray-300 px-3 py-2 font-medium text-gray-700 hover:bg-gray-50"
                    >
                        Client sign in
                    </Link>
                )}
            </div>
        </nav>
    )
}