import express from "express"
import { cancelPendingAppointment, createSession, deleteProfilePhoto, getClientDesc, getClients, getProfile, getTherapistAnalytics, getTherapistNotes, linkClientAccount, saveProfilePhoto, setClientArchived, slugCheck, updateProfile, updateStatus } from "../controllers/therapist.controller.js";
import { downloadInvoice } from "../controllers/payment.controller.js";
import { cancelTherapistSubscription, createTherapistSubscription, getTherapistPlanDetails, verifyTherapistSubscription } from "../controllers/subscription.controller.js";
import { receiveProfilePhoto } from "../middlewares/profilePhotoUpload.js";
import { getTherapistChatMessages, sendTherapistMessage } from "../controllers/therapistChat.controller.js";

const router = express.Router();

router.get('/profile/me',getProfile);
router.put('/profile/me',updateProfile);
router.post('/profile/me/photo', receiveProfilePhoto, saveProfilePhoto);
router.delete('/profile/me/photo', deleteProfilePhoto);
router.get('/dashboard/slugcheck', slugCheck);
router.get('/analytics', getTherapistAnalytics);
router.get('/notes', getTherapistNotes);
router.get('/plans', getTherapistPlanDetails);
router.post('/subscriptions', createTherapistSubscription);
router.post('/subscriptions/verify', verifyTherapistSubscription);
router.patch('/subscriptions/:subscriptionId/cancel', cancelTherapistSubscription);
router.get('/clients/', getClients);
router.get('/clients/:clientId/messages', getTherapistChatMessages);
router.post('/clients/:clientId/messages', sendTherapistMessage);
router.get('/clients/:clientId', getClientDesc);
router.patch('/clients/:clientId/link-account', linkClientAccount);
router.patch('/clients/:clientId/archive', setClientArchived);
router.patch('/clients/:clientId/status', updateStatus);
router.patch('/appointments/:appointmentId/cancel', cancelPendingAppointment);
router.post('/sessions/create-session', createSession);
router.get('/invoices/:invoiceId/download', downloadInvoice);
export default router;