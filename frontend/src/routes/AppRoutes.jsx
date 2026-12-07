import { useContext } from "react";
import { Route, Routes } from "react-router-dom";
import { AuthContext } from "../context/authContext.js";
import Login from "../views/auth/login";
import Register from "../views/auth/register";
import Dashboard from "../views/therapist/dashboard";
import Analytics from "../views/therapist/analytics";
import Notes from "../views/therapist/notes";
import ClientPortal from "../views/client/clientPortal";
import Home from "../views/home";
import Schedule from "../views/therapist/schedule";
import BookingSchedule from "../components/bookingSchedule";
import BookingConfirmation from "../components/confirmBooking";
import BookingComplete from "../components/bookingComplete";
import Clients from "../views/therapist/client";
import ClientProfile from "../views/therapist/clientProfile";
import Profile from "../components/profile";
import Navbar from "../components/navbar";
import Plans from "../views/therapist/plans";
import ClientAuth from "../views/client/clientAuth";
import ClientDashboard from "../views/client/clientDashboard";
export default function AppRoutes(){
    const { userData } = useContext(AuthContext);

    return (
        <Routes>
        <Route path="/" element={userData ? <Dashboard/> : <Home/>}/>
        <Route path="/login" element = {<Login/>}/>
        <Route path="/register" element = {<Register/>}/>
        <Route path="/client/login" element={<ClientAuth mode="login" />}/>
        <Route path="/client/register" element={<ClientAuth mode="register" />}/>
        <Route path="/client/account" element={<ClientDashboard />}/>
        <Route path="/therapist/dashboard" element = {<Dashboard/>}/>
        <Route path="/therapist/profile" element={<><Navbar/><Profile/></>}/>
        <Route path="/therapist/notes" element={<Notes/>}/>
        <Route path="/therapist/analytics" element={<Analytics/>}/>
        <Route path="/therapist/plans" element={<Plans/>}/>
        <Route path="/:slug" element={<ClientPortal/>}/>
        <Route path="/therapist/schedule" element = {<Schedule/>}/>
        <Route path="/:slug/book" element = {<BookingSchedule/>}/>
        <Route path="/:slug/booking" element = {<BookingSchedule/>}/>
        <Route path="/booking/confirmation" element = {<BookingConfirmation/>}/>
        <Route path="/booking/complete/:downloadToken" element={<BookingComplete/>}/>
        <Route path="/therapist/clients" element={<Clients/>}/>
        <Route path="/therapist/clients/:clientId" element={<ClientProfile/>}/>
        </Routes>
    )
}