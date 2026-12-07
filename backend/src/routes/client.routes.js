import express from "express"
import {getAvailableSchedule, bookAppointment, userSlug, checkClient, getTherapistAvatar } from "../controllers/client.controller.js";
import { optionalClientAuthMiddleware } from "../middlewares/clientAuth.middleware.js";

const router = express.Router();

router.get("/appointments/check-client/", checkClient)
router.post("/appointments/book", optionalClientAuthMiddleware, bookAppointment);
router.get("/client/:slug/available",getAvailableSchedule);
router.get("/client/:slug/avatar", getTherapistAvatar);
router.get("/client/:slug",userSlug);
export default router;