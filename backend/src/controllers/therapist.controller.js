
import Appointment from "../models/booking.js";
import Client from "../models/client.js";
import ClientAccount from "../models/clientAccount.js";
import Therapist from "../models/Therapist.js";
import Intake from "../models/intake.js";
import Session from "../models/session.js";
import Invoice from "../models/invoice.js";
import Payment from "../models/payment.js";
import razorpay from "../config/razorpay.js";
import mongoose from "mongoose";
import therapistPlans from "../config/therapist-plans.js";

export const getTherapistAnalytics = async (req, res) => {
    try {
        const therapistId = new mongoose.Types.ObjectId(req.user.userId);
        const now = new Date();
        const firstMonth = new Date(Date.UTC(
            now.getUTCFullYear(),
            now.getUTCMonth() - 5,
            1
        ));

        const [
            clientCount,
            appointmentCount,
            attendanceRows,
            paymentRows,
            monthlyPaymentRows,
            upcomingAppointments
        ] = await Promise.all([
            Client.countDocuments({
                therapistId,
                archivedAt: null,
                status: { $in: ["new", "active"] }
            }),
            Appointment.countDocuments({ therapistId }),
            Appointment.aggregate([
                { $match: { therapistId, status: "completed" } },
                {
                    $group: {
                        _id: null,
                        completedSessions: { $sum: 1 },
                        attendedClients: { $addToSet: "$clientId" },
                        minutesDevoted: {
                            $sum: {
                                $divide: [
                                    { $subtract: ["$endTime", "$startTime"] },
                                    60000
                                ]
                            }
                        }
                    }
                }
            ]),
            Payment.aggregate([
                { $match: { therapistId } },
                {
                    $group: {
                        _id: "$status",
                        count: { $sum: 1 },
                        amount: { $sum: "$amount" }
                    }
                }
            ]),
            Payment.aggregate([
                {
                    $match: {
                        therapistId,
                        createdAt: { $gte: firstMonth },
                        status: { $in: ["successful", "refunded"] }
                    }
                },
                {
                    $group: {
                        _id: {
                            $dateToString: {
                                format: "%Y-%m",
                                date: "$createdAt"
                            }
                        },
                        revenue: {
                            $sum: {
                                $cond: [
                                    { $eq: ["$status", "successful"] },
                                    "$amount",
                                    { $multiply: ["$amount", -1] }
                                ]
                            }
                        }
                    }
                }
            ]),
            Appointment.find({
                therapistId,
                status: "confirmed",
                startTime: { $gte: now }
            })
                .populate("clientId", "name")
                .sort({ startTime: 1 })
                .limit(5)
                .lean()
        ]);

        const paymentsByStatus = paymentRows.reduce((result, row) => {
            result[row._id] = row;
            return result;
        }, {});
        const paymentAmount = (status) => paymentsByStatus[status]?.amount || 0;
        const paymentCount = (status) => paymentsByStatus[status]?.count || 0;
        const attendance = attendanceRows[0] || {
            completedSessions: 0,
            attendedClients: [],
            minutesDevoted: 0
        };
        const monthlyRevenueByMonth = monthlyPaymentRows.reduce(
            (result, row) => {
                result[row._id] = row.revenue;
                return result;
            },
            {}
        );
        const monthlyRevenue = Array.from({ length: 6 }, (_, index) => {
            const date = new Date(firstMonth);
            date.setUTCMonth(date.getUTCMonth() + index);
            const month = date.toISOString().slice(0, 7);
            return {
                month,
                revenue: monthlyRevenueByMonth[month] || 0
            };
        });

        return res.status(200).json({
            summary: {
                activeClients: clientCount,
                totalAppointments: appointmentCount,
                sessionsAttended: attendance.completedSessions,
                clientsAttended: attendance.attendedClients.length,
                hoursDevoted: Number((attendance.minutesDevoted / 60).toFixed(1)),
                netRevenue: paymentAmount("successful") - paymentAmount("refunded"),
                successfulPayments: paymentCount("successful"),
                failedPayments: paymentCount("failed"),
                pendingPayments: paymentCount("created") + paymentCount("pending"),
                refundedPayments: paymentCount("refunded")
            },
            monthlyRevenue,
            upcomingAppointments
        });
    } catch (error) {
        console.error("Get therapist analytics error:", error);

        return res.status(500).json({
            message: "Could not load therapist analytics."
        });
    }
};

export const getTherapistNotes = async (req, res) => {
    try {
        const sessions = await Session.find({
            therapistId: req.user.userId
        })
            .populate("clientId", "name email")
            .populate("appointmentId", "startTime endTime")
            .sort({ createdAt: -1 })
            .lean();

        return res.status(200).json(sessions);
    } catch (error) {
        console.error("Get therapist notes error:", error);

        return res.status(500).json({
            message: "Could not load session notes."
        });
    }
};

export const getProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const userData = await Therapist.findOne({
            _id: userId
        }).select("-password_hash -createdAt -updatedAt +profileImageData")

        if (!userData) {
            return res.status(404).json({ message: "Therapist profile not found." });
        }

        const response = userData.toObject();
        response.hasProfileImage = Boolean(response.profileImageData?.length);
        delete response.profileImageData;
        delete response.profileImageContentType;

        return res.status(200).json(response);
    } catch (error) {
        console.error("Get therapist profile error:", error);
        return res.status(500).json({ message: "Could not load therapist profile." })
    }


}

export const updateProfile = async (req, res) => {
    try {
        const userId = req.user.userId;
        const data = req.body;
        if (typeof data.slug !== "string" || typeof data.name !== "string") {
            return res.status(400).json({ message: "Name and profile URL are required." });
        }

        data.slug = data.slug.toLowerCase().replace(/[^a-z0-9-]/g, '-');

        const existingSlug = await Therapist.findOne({
            slug: data.slug,
            _id: { $ne: userId }
        })
        if (existingSlug) return res.status(400).json({ message: "Slug is already taken" });

        if (typeof data.onlineStatus !== "boolean") {
            return res.status(400).json({ message: "Online status must be enabled or disabled." });
        }

        const profileImageUrl = typeof data.profileImageUrl === "string"
            ? data.profileImageUrl.trim()
            : "";
        if (profileImageUrl) {
            try {
                if (new URL(profileImageUrl).protocol !== "https:") {
                    throw new Error("Invalid profile photo URL protocol.");
                }
            } catch {
                return res.status(400).json({
                    message: "Profile photo links must be valid HTTPS URLs."
                });
            }
        }

        await Therapist.updateOne(
            { _id: userId },
            {
                $set: {
                    name: data.name.trim(),
                    slug: data.slug,
                    bio: data.bio,
                    specializations: data.specializations,
                    languages: data.languages,
                    profileImageUrl,
                    onlineStatus: data.onlineStatus
                }
            }

        )

        return res.status(200).json({ message: "Saved Changes Successfully" });
    } catch (error) {
        console.error("Update therapist profile error:", error);
        return res.status(500).json({ message: "Cannot update profile" });
    }
}

export const saveProfilePhoto = async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ message: "Choose an image to upload." });
        }

        const { buffer, mimetype } = req.file;
        const isPng = buffer.length >= 8 &&
            buffer.subarray(0, 8).equals(
                Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
            );
        const isJpeg = buffer.length >= 3 &&
            buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
        const isWebp = buffer.length >= 12 &&
            buffer.toString("ascii", 0, 4) === "RIFF" &&
            buffer.toString("ascii", 8, 12) === "WEBP";
        const validImage = (
            (mimetype === "image/png" && isPng) ||
            (mimetype === "image/jpeg" && isJpeg) ||
            (mimetype === "image/webp" && isWebp)
        );

        if (!validImage) {
            return res.status(400).json({
                message: "The uploaded file is not a valid JPEG, PNG, or WebP image."
            });
        }

        await Therapist.updateOne(
            { _id: req.user.userId },
            {
                $set: {
                    profileImageData: buffer,
                    profileImageContentType: mimetype,
                    profileImageUrl: ""
                }
            }
        );

        return res.status(200).json({
            message: "Profile photo uploaded.",
            hasProfileImage: true
        });
    } catch (error) {
        console.error("Save therapist profile photo error:", error);
        return res.status(500).json({ message: "Could not save profile photo." });
    }
};

export const deleteProfilePhoto = async (req, res) => {
    try {
        await Therapist.updateOne(
            { _id: req.user.userId },
            {
                $unset: {
                    profileImageData: "",
                    profileImageContentType: ""
                },
                $set: {
                    profileImageUrl: ""
                }
            }
        );

        return res.status(200).json({ message: "Profile photo removed." });
    } catch (error) {
        console.error("Delete therapist profile photo error:", error);
        return res.status(500).json({ message: "Could not remove profile photo." });
    }
};

export const slugCheck = async (req, res) => {
    try {
        const { slug, _id } = req.query;
        const existingSlug = await Therapist.findOne({
            slug: slug,
            _id: { $ne: _id }
        });

        const CurrentUser = await Therapist.findOne({
            _id: _id
        })
        if (existingSlug) return res.status(200).json({ slugAvailable: false });
        else if (!existingSlug && CurrentUser.slug === slug) {
            return res.status(200).json({ slugAvailable: "" });
        }
        return res.status(200).json({ slugAvailable: true });

    } catch (error) {
        return res.status(500).json({ message: error });
    }
}

export const getClients = async (req, res) => {
    try {
        const userId = req.user.userId;

        const { search, status } = req.query;

        // Base query: only this therapist's clients
        const query = { therapistId: userId };

        if (status === "archived") {
            query.archivedAt = { $ne: null };
        } else {
            query.archivedAt = null;
        }

        // Filter by status
        if (status && status !== "all" && status !== "archived") {
            query.status = status;
        }

        // Search by name, email, or phone
        if (search) {
            query.$or = [
                {
                    name: {
                        $regex: search,
                        $options: "i"
                    }
                },
                {
                    email: {
                        $regex: search,
                        $options: "i"
                    }
                },
                {
                    phone: {
                        $regex: search,
                        $options: "i"
                    }
                }
            ];
        }

        const clients = await Client.find(query)
            .sort({ createdAt: -1 });

        return res.status(200).json(clients);

    } catch (error) {

        console.error("Get clients error:", error);

        return res.status(500).json({
            message: "Something went wrong while fetching clients."
        });
    }
};

export const getClientDesc = async (req, res) => {
    try {
        const { userId } = req.user;
        const { clientId } = req.params;

        const client = await Client.findOne({
            therapistId: userId,
            _id: clientId
        })

        if (!client) {
            return res.status(404).json({ message: "Client not found" });
        }
        const intake = await Intake.findOne({
            therapistId: userId,
            clientId: clientId
        });

        const allAppointments = await Appointment.find({
            therapistId: userId,
            clientId: clientId
        }).sort({ startTime: -1 });

        const lastSession = await Appointment.findOne({
            therapistId: userId,
            clientId: clientId,
            status: "completed"
        }).sort({ endTime: -1 });

        const sessions = await Session.find({
            therapistId: userId,
            clientId: clientId
        })
            .populate("appointmentId")
            .sort({ createdAt: -1 });

        const invoices = await Invoice.find({
            therapistId: userId,
            clientId: clientId
        })
            .select("-downloadToken")
            .sort({ invoiceDate: -1 });

        return res.status(200).json({
            client,
            intake,
            allAppointments,
            lastSession,
            sessions,
            invoices
        });
    } catch (error) {
        return res.status(500).json({ message: error })
    }
}

export const linkClientAccount = async (req, res) => {
    try {
        const client = await Client.findOne({
            _id: req.params.clientId,
            therapistId: req.user.userId
        });

        if (!client) {
            return res.status(404).json({ message: "Client not found." });
        }

        if (client.accountLinkConfirmed) {
            return res.status(409).json({
                message: "This client record is already linked to an account."
            });
        }

        const account = await ClientAccount.findOne({
            email: client.email.trim().toLowerCase()
        }).select("_id");

        if (!account) {
            return res.status(404).json({
                message: "No client account exists with this client's email address."
            });
        }

        client.accountId = account._id;
        client.accountLinkConfirmed = true;
        client.accountLinkedAt = null;
        await client.save();

        return res.status(200).json({
            message: "The client account has been linked. Its owner can now access this record.",
            accountId: account._id,
            accountLinkConfirmed: true
        });
    } catch (error) {
        console.error("Link client account error:", error);
        return res.status(500).json({
            message: "Could not link this client account."
        });
    }
};

export const setClientArchived = async (req, res) => {
    try {
        const { userId } = req.user;
        const { clientId } = req.params;
        const { archived } = req.body;

        if (typeof archived !== "boolean") {
            return res.status(400).json({
                message: "Choose whether to archive or restore this client."
            });
        }

        const client = await Client.findOneAndUpdate(
            { _id: clientId, therapistId: userId },
            { $set: { archivedAt: archived ? new Date() : null } },
            { new: true, runValidators: true }
        );

        if (!client) {
            return res.status(404).json({
                message: "Client not found."
            });
        }

        return res.status(200).json({
            message: archived
                ? "Client archived. Their records are preserved."
                : "Client restored.",
            archivedAt: client.archivedAt
        });
    } catch (error) {
        console.error("Update client archive error:", error);

        return res.status(500).json({
            message: "Could not update client archive status."
        });
    }
};

export const cancelPendingAppointment = async (req, res) => {
    try {
        const therapistId = req.user.userId;
        const { appointmentId } = req.params;
        const appointment = await Appointment.findOne({
            _id: appointmentId,
            therapistId
        });

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found."
            });
        }

        if (appointment.status !== "pending") {
            return res.status(409).json({
                message: "Only unpaid pending bookings can be cancelled."
            });
        }

        const [successfulPayment, invoice] = await Promise.all([
            Payment.findOne({
                appointmentId,
                status: "successful"
            }),
            Invoice.findOne({ appointmentId })
        ]);

        if (successfulPayment || invoice) {
            return res.status(409).json({
                message: "This booking has payment history and cannot be cancelled here."
            });
        }

        const payments = await Payment.find({ appointmentId });
        for (const payment of payments) {
            const order = await razorpay.orders.fetch(payment.orderId);

            if (order.status === "paid") {
                return res.status(409).json({
                    message: "This booking has a completed payment and cannot be cancelled."
                });
            }
        }

        appointment.status = "cancelled";
        await appointment.save();

        return res.status(200).json({
            message: "Unpaid booking cancelled. Its time is available again."
        });
    } catch (error) {
        console.error("Cancel pending appointment error:", error);

        return res.status(500).json({
            message: "Could not cancel this booking."
        });
    }
};

export const updateStatus = async (req, res) => {
    try {
        const therapistId = req.user.userId;
        const { clientId } = req.params;
        const { status } = req.body;

        const allowedStatuses = ["new", "active", "inactive"];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid status"
            });
        }

        const client = await Client.findOneAndUpdate(
            {
                _id: clientId,
                therapistId
            },
            {
                status
            },
            { returnDocument: 'after' }
        );

        if (!client) {
            return res.status(404).json({
                message: "Client not found"
            });
        }

        res.status(200).json(client);

    } catch (error) {
        res.status(500).json({
            message: "Error updating client status",
            error: error.message
        });
    }
}

export const createSession = async (req, res) => {
    try {
        const { userId } = req.user;

        const {
            clientId,
            appointmentId,
            notes,
            progress,
            currentConcerns
        } = req.body;

        // Required fields
        if (!clientId || !appointmentId || !notes) {
            return res.status(400).json({
                message: "Client, appointment and notes are required."
            });
        }

        // Check client belongs to therapist
        const client = await Client.findOne({
            _id: clientId,
            therapistId: userId
        });

        if (!client) {
            return res.status(404).json({
                message: "Client not found."
            });
        }

        // Check appointment belongs to this therapist and client
        const appointment = await Appointment.findOne({
            _id: appointmentId,
            therapistId: userId,
            clientId: clientId
        });

        if (!appointment) {
            return res.status(404).json({
                message: "Appointment not found."
            });
        }

        // Only completed appointments can have session records
        if (appointment.status !== "completed"&&appointment.status !== "pending") {
            return res.status(400).json({
                message: "Session records can only be created for completed appointments."
            });
        }

        // Check if session already exists
        const existingSession = await Session.findOne({
            appointmentId
        });

        if (existingSession) {
            return res.status(409).json({
                message: "A session record already exists for this appointment."
            });
        }

        // Create session
        const session = await Session.create({
            therapistId: userId,
            clientId,
            appointmentId,
            notes: notes.trim(),
            progress: progress?.trim() || "",
            currentConcerns: currentConcerns?.trim() || ""
        });

        return res.status(201).json({
            message: "Session record created successfully.",
            session
        });

    } catch (error) {
        console.error("Create session error:", error);

        return res.status(500).json({
            message: "Something went wrong while creating the session record."
        });
    }
};