import { fromZonedTime } from "date-fns-tz";
import Therapist from "../models/Therapist.js";
import schedule from "../models/schedule.js";
import Appointment from "../models/booking.js";
import client from "../models/client.js";
import Intake from "../models/intake.js"
import TherapistSubscription from "../models/therapistSubscription.js";
import therapistPlans from "../config/therapist-plans.js";
export const userSlug = async (req, res) => {
    try {

        const { slug } = req.params;


        const user = await Therapist.findOne({
            slug: slug
        }).select(
            "name slug bio specializations languages profileImageUrl onlineStatus +profileImageData +profileImageContentType"
        )

        if (!user) {    
            return res.status(404).json({ message: "Profile not found in database" });
        }

        const profile = user.toObject();
        profile.hasProfileImage = Boolean(profile.profileImageData?.length);
        delete profile.profileImageData;
        delete profile.profileImageContentType;

        return res.status(200).json({
            message: "Profile fetched successfull",
            data: profile
        })
    } catch (error) {
        return res.status(404).json({ message: "Profile Not Found" })
    }
}

export const getTherapistAvatar = async (req, res) => {
    try {
        const therapist = await Therapist.findOne({ slug: req.params.slug })
            .select("+profileImageData +profileImageContentType");

        if (!therapist?.profileImageData?.length) {
            return res.status(404).end();
        }

        res.set("Cache-Control", "public, max-age=0, must-revalidate");
        res.type(therapist.profileImageContentType);
        return res.send(therapist.profileImageData);
    } catch (error) {
        console.error("Get therapist avatar error:", error);
        return res.status(500).json({ message: "Could not load therapist photo." });
    }
};


export const getAvailableSchedule = async (req, res) => {
    const { date } = req.query;
    const { slug } = req.params;

    try {
        const tp = await Therapist.findOne({ slug });

        if (!tp) {
            return res.status(404).json({
                message: "Therapist not found or deleted"
            });
        }

        const tpSchedule = await schedule.findOne({
            therapistId: tp._id
        });

        if (!tpSchedule) {
            return res.status(404).json({
                message: "Schedule not found"
            });
        }
        const isBlocked = tpSchedule.blockedDates.some(
            d => d.toISOString().split("T")[0] === date
        );

        if (isBlocked) {
            return res.status(200).json([]);
        }

        const formattedDate = new Date(`${date}T12:00:00Z`);

        const dayName = new Intl.DateTimeFormat("en-US", {
            weekday: "long",
            timeZone: tpSchedule.timeZone
        }).format(formattedDate);

        const daySchedule = tpSchedule.weeklySchedule.find(
            obj =>
                obj.day === dayName.toLowerCase() &&
                obj.isWorking === true
        );

        if (!daySchedule) {
            return res.status(404).json({
                message: "No available Schedule for this Day"
            });
        }

        const sessionTime = tpSchedule.sessionDurationMinutes;
        const bufferTime = tpSchedule.bufferTimeMinutes;
        const timeZone = tpSchedule.timeZone;

        const allSlots = [];

        //fromZonedTime converts to utc 

        for (const slot of daySchedule.slots) {

            let t = fromZonedTime(
                `${date} ${slot.startTime}`,
                timeZone
            );

            const endDay = fromZonedTime(
                `${date} ${slot.endTime}`,
                timeZone
            );

            while (t < endDay) {

                const slotStart = new Date(t);

                const slotEnd = new Date(t);

                slotEnd.setUTCMinutes(
                    slotEnd.getUTCMinutes() + sessionTime
                );

                if (slotEnd > endDay) {
                    break;
                }

                allSlots.push([
                    slotStart,
                    slotEnd
                ]);

                t = new Date(slotEnd);

                t.setUTCMinutes(
                    t.getUTCMinutes() + bufferTime
                );
            }
        }
        const appointments = await Appointment.find({
            therapistId: tp._id,
            status: {
                $in: ["pending", "confirmed"]
            },
            startTime: {
                $lt: new Date(`${date}T23:59:59.999Z`)
            },
            endTime: {
                $gt: new Date(`${date}T00:00:00.000Z`)
            }
        });



        const availableSlots = allSlots.filter(
            ([start, end]) =>
                !appointments.some(
                    appointment =>
                        appointment.startTime < end &&
                        appointment.endTime > start
                )
        );

        return res.status(200).json(
            availableSlots
        );

    } catch (error) {
        console.error(error);

        return res.status(500).json({
            message: "Internal Server Error"
        });
    }
};


export const checkClient = async (req, res) => {
    try {
        const { slug, email } = req.query;

        if (!slug || !email) {
            return res.status(400).json({
                message: "Slug and email are required."
            });
        }

        const therapist = await Therapist.findOne({ slug });

        if (!therapist) {
            return res.status(404).json({
                message: "Therapist not found."
            });
        }

        const existingClient = await client.findOne({
            therapistId: therapist._id,
            email: email.toLowerCase().trim()
        });

        return res.status(200).json({
            exists: !!existingClient
        });

    } catch (error) {
        return res.status(500).json({
            message: "Something went wrong."
        });
    }
}


export const bookAppointment = async (req, res) => {
    try {
        const {
            slug,
            startTime,
            endTime,
            bookingFor,
            clientData,
            bookerData
        } = req.body;

        // Basic validation
        if (!slug || !startTime || !endTime || !clientData || !bookingFor) {
            return res.status(400).json({
                message: "Required booking information is missing."
            });
        }

        const {
            name,
            email,
            phone,

            // Intake data
            dateOfBirth,
            gender,
            address,
            presentingConcern,
            goalsForTherapy,
            previousTherapy,
            relevantHistory,
            emergencyContact,

            consentAccepted
        } = clientData;

        const clientName = typeof name === "string" ? name.trim() : "";
        const clientEmail = typeof email === "string"
            ? email.trim().toLowerCase()
            : "";
        const clientPhone = typeof phone === "string" ? phone.trim() : "";

        // Required fields
        if (!clientName || !clientEmail || !clientPhone) {
            return res.status(400).json({
                message: "Name, email and phone of client are required."
            });
        }

        const authenticatedSelfBooking =
            Boolean(req.clientAccount) && bookingFor === "myself";
        if (
            authenticatedSelfBooking &&
            clientEmail !== req.clientAccount.email
        ) {
            return res.status(400).json({
                message: "To save this booking to your account, use the email address on your signed-in client account."
            });
        }

        if (!consentAccepted) {
            return res.status(400).json({
                message: "You must accept the agreement before booking."
            });
        }
        let finalBookerData;
        if (bookingFor === "myself") {
            finalBookerData = {
                name: clientName,
                email: clientEmail,
                phone: clientPhone
            };
        }
        else if (bookingFor === "someoneElse") {
            const bookerName = typeof bookerData?.name === "string"
                ? bookerData.name.trim()
                : "";
            const bookerEmail = typeof bookerData?.email === "string"
                ? bookerData.email.trim().toLowerCase()
                : "";
            const bookerPhone = typeof bookerData?.phone === "string"
                ? bookerData.phone.trim()
                : "";

            if (
                !bookerName ||
                !bookerEmail ||
                !bookerPhone
            ) {
                return res.status(400).json({
                    message: "Booker name, email and phone are required."
                });
            }

            finalBookerData = {
                name: bookerName,
                email: bookerEmail,
                phone: bookerPhone
            };
        }
        else {
            return res.status(400).json({
                message: "Invalid booking type."
            });
        }
        // Find therapist
        const therapist = await Therapist.findOne({ slug });

        if (!therapist) {
            return res.status(404).json({
                message: "Therapist not found."
            });
        }

        // Validate appointment time
        const start = new Date(startTime);
        const end = new Date(endTime);

        if (
            Number.isNaN(start.getTime()) ||
            Number.isNaN(end.getTime())
        ) {
            return res.status(400).json({
                message: "Invalid appointment time."
            });
        }

        if (end <= start) {
            return res.status(400).json({
                message: "Invalid appointment duration."
            });
        }

        // Check whether slot is already booked
        const existingAppointment = await Appointment.findOne({
            therapistId: therapist._id,

            status: {
                $in: ["pending", "confirmed"]
            },

            startTime: {
                $lt: end
            },

            endTime: {
                $gt: start
            }
        });

        if (existingAppointment) {
            return res.status(409).json({
                message: "This appointment slot is no longer available."
            });
        }

        // Find client using therapist + email
        let existingClient = await client.findOne({
            therapistId: therapist._id,
            email: clientEmail
        });

        if (
            authenticatedSelfBooking &&
            existingClient?.accountLinkConfirmed &&
            existingClient.accountId?.toString() !==
                req.clientAccount._id.toString()
        ) {
            return res.status(409).json({
                message: "This client record is linked to a different account. Contact the therapist to resolve the link before booking."
            });
        }

        if (!existingClient) {
            const subscription = await TherapistSubscription.findOne({
                therapistId: therapist._id,
                status: "active"
            }).sort({ createdAt: -1 });
            const hasPaidPlan = subscription &&
                (!subscription.currentEnd || subscription.currentEnd > new Date());
            const plan = therapistPlans.find(
                (item) => item.key === (hasPaidPlan ? subscription.planKey : "starter")
            );

            if (plan.maxActiveClients !== null) {
                const activeClientCount = await client.countDocuments({
                    therapistId: therapist._id,
                    archivedAt: null,
                    status: { $in: ["new", "active"] }
                });

                if (activeClientCount >= plan.maxActiveClients) {
                    return res.status(403).json({
                        message: `Your ${plan.name} plan allows up to ${plan.maxActiveClients} active clients. Upgrade your plan or archive an inactive client to continue.`
                    });
                }
            }
        }

        let isNewClient = false;

        // =========================
        // NEW CLIENT
        // =========================

        if (!existingClient) {

            isNewClient = true;

            // Create client
            existingClient = await client.create({
                therapistId: therapist._id,
                accountId: authenticatedSelfBooking
                    ? req.clientAccount._id
                    : null,
                accountLinkedAt: authenticatedSelfBooking
                    ? new Date()
                    : null,
                name: clientName,
                email: clientEmail,
                phone: clientPhone
            });

            // Create initial intake
            await Intake.create({
                clientId: existingClient._id,
                therapistId: therapist._id,

                dateOfBirth,
                gender,
                address,

                presentingConcern,
                goalsForTherapy,
                previousTherapy,
                relevantHistory,

                emergencyContact,

                consent: {
                    accepted: true,
                    acceptedAt: new Date()
                }
            });
        } else {
            existingClient.name = clientName;
            existingClient.email = clientEmail;
            existingClient.phone = clientPhone;
            existingClient.archivedAt = null;
            if (
                authenticatedSelfBooking &&
                !existingClient.accountLinkConfirmed
            ) {
                existingClient.accountId = req.clientAccount._id;
                existingClient.accountLinkedAt =
                    existingClient.accountLinkedAt || new Date();
            }
            await existingClient.save();
        }

        // =========================
        // CREATE APPOINTMENT
        // =========================

        const appointment = await Appointment.create({
            therapistId: therapist._id,
            clientId: existingClient._id,
            bookedBy: finalBookerData,
            startTime: start,
            endTime: end,
            status: "pending"
        });

        return res.status(201).json({
            message: "Appointment created successfully.",
            appointment,
            isNewClient
        });

    } catch (error) {

        console.error("Book appointment error:", error);

        return res.status(500).json({
            message: "Something went wrong while booking the appointment."
        });
    }


};

