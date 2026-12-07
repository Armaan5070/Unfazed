import { useContext } from "react"
import { AuthContext } from "../context/authContext.js"
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";

export default function Navbar(){
    const navigate = useNavigate();
    const {userData, logout} = useContext(AuthContext);
    const [menuOpen, setMenuOpen] = useState(false);
    function handleLogout(){
        logout();
        navigate("/");
    }
    return (
        <nav className="px-8 py-5">
            <div className="flex items-center justify-between">
                {/* Logo */}
                <Link to="/" className="logo font-semibold text-gray-900">
                    UNFAZED
                </Link>

                {/* Desktop Menu */}
                <div className="hidden md:block options">
                    <ul className="flex items-center gap-5">
                        <li><Link to="/therapist/dashboard">Dashboard</Link></li>
                        <li> <Link to="/therapist/clients">Clients</Link></li>
                        <li><Link to="/therapist/schedule">Schedule</Link></li>
                        <li><Link to="/therapist/notes">Notes</Link></li>
                        <li><Link to="/therapist/analytics">Analytics</Link></li>
                        <li><Link to="/therapist/plans">Plans</Link></li>
                        <li><Link to="/therapist/profile">Profile</Link></li>
                    </ul>
                </div>

                {/* Desktop Profile */}
                <div className="hidden md:flex md:items-center md:gap-5 profile">
                    <Link
                        to="/client/login"
                        className="text-sm font-medium text-gray-700 hover:text-black"
                    >
                        Client sign in
                    </Link>
                    {userData ? (
                        <div className="flex items-center gap-5">
                            <div>{userData.name}</div>
                            <button onClick={handleLogout}>Logout</button>
                        </div>
                    ) : (
                        <Link to="/login">Therapist sign in</Link>
                    )}
                </div>

                {/* Hamburger */}
                <button
                    className="md:hidden text-2xl"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-label="Toggle menu"
                >
                    {menuOpen ? "✕" : "☰"}
                </button>
            </div>

            {/* Mobile Menu */}
            {menuOpen && (
                <div className="md:hidden mt-5 border-t pt-5">
                    <ul className="flex flex-col gap-4">
                        <li>
                            <Link to="/therapist/dashboard" onClick={() => setMenuOpen(false)}>
                                Dashboard
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/clients" onClick={() => setMenuOpen(false)}>
                                Clients
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/schedule" onClick={() => setMenuOpen(false)}>
                                Schedule
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/notes" onClick={() => setMenuOpen(false)}>
                                Notes
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/analytics" onClick={() => setMenuOpen(false)}>
                                Analytics
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/plans" onClick={() => setMenuOpen(false)}>
                                Plans
                            </Link>
                        </li>

                        <li>
                            <Link to="/therapist/profile" onClick={() => setMenuOpen(false)}>
                                Profile
                            </Link>
                        </li>

                        <li>
                            <Link to="/client/login" onClick={() => setMenuOpen(false)}>
                                Client sign in
                            </Link>
                        </li>

                        <li className="pt-2 border-t">
                            {userData ? (
                                <div className="flex flex-col gap-3">
                                    <div>{userData.name}</div>
                                    <button
                                        className="text-left"
                                        onClick={() => {
                                            logout();
                                            setMenuOpen(false);
                                        }}
                                    >
                                        Logout
                                    </button>
                                </div>
                            ) : (
                                <Link
                                    to="/login"
                                    onClick={() => setMenuOpen(false)}
                                >
                                    Therapist sign in
                                </Link>
                            )}
                        </li>
                    </ul>
                </div>
            )}
        </nav>
    );
}