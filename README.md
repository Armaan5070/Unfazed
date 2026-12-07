# Unfazed

**Unfazed** is a full-stack therapy and wellness appointment-management platform connecting therapists with clients. Therapists can publish a custom booking profile, configure timezone-aware availability, manage client records, and log session notes. Clients can browse therapist profiles, book available slots, complete intake forms, and pay securely via Razorpay with automated PDF invoice generation.

**Live Application:** https://unfazed-rho.vercel.app/  
**Repository:** https://github.com/Armaan5070/unfazed

---
## Screenshots

### Therapist Dashboard & Booking Flow
| Therapist Dashboard | Therapist Schedule | Public Client Booking |
| :---: | :---: | :---: |
| <img src="https://github.com/user-attachments/assets/09a399d2-06e6-49cd-9ec4-5f93ac8c6984" alt="Therapist Dashboard" width="300" /> | <img src="https://github.com/user-attachments/assets/38e4ee8d-54af-4d46-83b8-dd9fbd6bb9c8" alt="Therapist Schedule" width="220" /> | <img src="https://github.com/user-attachments/assets/6ffbcd43-19cc-4846-99ca-2bdfdff5d770" alt="Client Booking" width="220" /> |

### Client Management, Notes & Invoicing
| Client Directory | Client Records | Session Notes | Generated PDF Invoice |
| :---: | :---: | :---: | :---: |
| <img src="https://github.com/user-attachments/assets/52406e8f-5388-4bd9-afec-8658a8537fa1" alt="Client Directory" width="250" /> | <img src="https://github.com/user-attachments/assets/76338945-88a9-44a9-965c-d0e9d6ca2207" alt="Client Records" width="250" /> | <img src="https://github.com/user-attachments/assets/c106e8cb-75a0-44f0-ad9c-7132d5fc293d" alt="Session Notes" width="250" /> | <img src="https://github.com/user-attachments/assets/4cce85ec-9108-4c14-b8cd-5b07ad000dc3" alt="Generated PDF Invoice" width="220" /> |
---

## Contents

- [Features](#features)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Application Flow](#application-flow)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Backend API](#backend-api)
- [Data Models](#data-models)
- [Payments & Invoices](#payments--invoices)
- [Future Improvements](#future-improvements)

---

## Features

### Therapist Experience
- **Authentication & Security:** Therapist registration and login with `bcrypt` password hashing and stateless JWT authentication.
- **Public Profile & Custom Slugs:** Configurable biography, specializations, languages, and live slug availability checks.
- **Granular Scheduling Engine:** Weekly working hours with custom session durations, buffer times, timezone support (`date-fns-tz`), minimum advance notice, and blocked dates.
- **Client CRM & Session Logs:** Filterable client directory (`new`, `active`, `inactive`), detailed intake history views, and structured session notes tracking progress and concerns.

### Client Booking Experience
- **Dynamic Slot Calculation:** Real-time slot generation accounting for weekly schedules, buffer times, blocked dates, and existing `pending`/`confirmed` bookings.
- **Flexible Booking & Intake:** Book for oneself or on behalf of someone else, with automated existing-client lookup by email and full intake/consent capture for new clients.

### Payments & Automated Invoicing
- **Razorpay Checkout & Webhooks:** End-to-end INR order creation, HMAC payment signature verification, and raw-body `payment.captured` webhook handling.
- **PDF Invoice Generation:** Automatic creation of database invoice records and downloadable PDF invoices using `PDFKit` upon payment capture.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, Vite, React Router, Tailwind CSS |
| **Forms & UI** | React Hook Form, React Day Picker, Axios |
| **Backend** | Node.js, Express 5, express-validator |
| **Database** | MongoDB, Mongoose |
| **Auth & Security** | JSON Web Tokens (JWT), bcrypt, CORS |
| **Date & Time** | date-fns, date-fns-tz |
| **Payments & Docs** | Razorpay SDK & Webhooks, PDFKit |

---

## Project Structure

```text
unfazed/
├── backend/
│   ├── invoices/                 # Generated PDF invoices
│   ├── src/
│   │   ├── config/               # MongoDB, Razorpay, session pricing
│   │   ├── controllers/          # Route handlers and business logic
│   │   ├── middlewares/          # JWT authentication middleware
│   │   ├── models/               # Mongoose schemas
│   │   ├── routes/               # Express route definitions
│   │   ├── services/             # PDFKit invoice generation service
│   │   └── utils/                # Shared helpers (slug generation, etc.)
│   ├── seedScript.js
│   ├── server.js
│   └── package.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── api/                  # Configured Axios instance
│   │   ├── assets/
│   │   ├── components/           # Reusable UI components
│   │   ├── context/              # Auth and Toast state providers
│   │   ├── routes/               # Protected and public route definitions
│   │   ├── views/
│   │   │   ├── auth/             # Login & registration pages
│   │   │   ├── client/           # Public booking portal & checkout
│   │   │   └── therapist/        # Dashboard, schedule, and client views
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── package.json
│
└── README.md
```

---

## Application Flow

1. **Setup:** A therapist registers, logs in, sets up a unique public profile slug, and configures weekly working hours.
2. **Discovery & Slot Selection:** A client visits the therapist's public URL, selects a date, and picks from dynamically calculated available time slots.
3. **Intake & Pending Reservation:** New clients submit intake details and consent; the backend creates an appointment in `pending` status.
4. **Payment & Webhook Confirmation:** The frontend initiates Razorpay checkout. Once Razorpay sends a verified `payment.captured` webhook event to `/verify-webhook`, the backend confirms the appointment and generates a PDF invoice.
5. **Session Management:** The therapist views the confirmed booking, updates client status, and records post-session notes.

---

## Getting Started

### Prerequisites
- **Node.js** (v18+ recommended) and **npm**
- **MongoDB** (local instance or MongoDB Atlas URI)
- **Razorpay** test/live API credentials

### 1. Clone the Repository
```bash
git clone https://github.com/Armaan5070/unfazed.git
cd unfazed
```

### 2. Backend Setup
```bash
cd backend
npm install
```
Create a `.env.local` file inside `backend/` (see [Environment Variables](#environment-variables)) and start the server:
```bash
npm run dev
```
The API runs on `http://localhost:<PORT>` and returns `Backend API running` at `/`.

### 3. Frontend Setup
Open a new terminal window:
```bash
cd frontend
npm install
```
Create a `.env` file inside `frontend/` and launch the Vite dev server:
```bash
npm run dev
```
The frontend will be available at `http://localhost:5173`.

---

## Environment Variables

### Backend (`backend/.env.local`)
| Variable | Description |
| :--- | :--- |
| `PORT` | Port number for the Express server (e.g., `5000`) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET_KEY` | Secret key for signing and verifying JWT tokens |
| `VERCEL_FRONTEND` | Allowed frontend origin for CORS |
| `RAZORPAY_KEY_ID` | Razorpay API Key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay API Key Secret for order creation & signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | Secret used to validate `x-razorpay-signature` headers |

### Frontend (`frontend/.env`)
| Variable | Description |
| :--- | :--- |
| `VITE_BACKEND_API` | Base URL of the backend server (e.g., `http://localhost:5000`) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Key ID for client checkout |

---

## Backend API

Protected routes require a valid Bearer token in the request header:
```http
Authorization: Bearer <JWT>
```

### Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/register` | Public | Register a new therapist account |
| `POST` | `/login` | Public | Authenticate therapist and issue JWT |

### Therapist Profile, Clients & Schedule
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/therapist/profile/me` | Protected | Get logged-in therapist profile |
| `PUT` | `/therapist/profile/me` | Protected | Update therapist profile details |
| `GET` | `/therapist/dashboard/slugcheck` | Protected | Check public URL slug availability |
| `GET` | `/therapist/clients/` | Protected | List clients (supports `search` & `status` queries) |
| `GET` | `/therapist/clients/:clientId` | Protected | Get client profile, intake, appointments & sessions |
| `PATCH` | `/therapist/clients/:clientId/status` | Protected | Update client status (`new`, `active`, `inactive`) |
| `POST` | `/therapist/sessions/create-session` | Protected | Log a therapy session record |
| `GET` | `/therapist/schedule` | Protected | Fetch therapist availability rules |
| `PUT` | `/therapist/schedule` | Protected | Create or update weekly schedule & blocked dates |

### Client Booking & Payments
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/client/:slug` | Public | Fetch public therapist profile by slug |
| `GET` | `/client/:slug/available` | Public | Get available time slots for a given `date` |
| `GET` | `/appointments/check-client/` | Public | Lookup existing client by `slug` and `email` |
| `POST` | `/appointments/book` | Public | Create a pending appointment and save intake data |
| `POST` | `/create-order` | Public | Initialize a Razorpay payment order |
| `POST` | `/verify-payment` | Public | Verify Razorpay checkout payment signature |
| `POST` | `/verify-webhook` | Webhook | Process raw-body `payment.captured` events |

---

## Data Models

| Model | Key Responsibilities |
| :--- | :--- |
| `Therapist` | Account credentials, profile bio, public slug, specializations, languages |
| `Schedule` | Working hours, timezone, session duration, buffer time, advance window, blocked dates |
| `Appointment` | Therapist-client link, scheduled time window, booking contact, status |
| `Client` | Contact details, therapist relationship, lifecycle status, tags |
| `Intake` | Presenting concerns, therapy goals, medical/personal history, emergency contact, consent |
| `Payment` | Razorpay order/payment IDs, INR amount, payment state |
| `Invoice` | Transaction metadata, billing amounts, generated PDF file path |
| `Session` | Clinical session notes, client progress, current concerns |

---

## Payments & Invoices

- Session pricing is configured in `backend/src/config/session-price.js` (currently **₹1,000**).
- The `/verify-webhook` route parses the raw JSON request body to validate the `x-razorpay-signature` header against `RAZORPAY_WEBHOOK_SECRET`.
- Upon receiving a verified `payment.captured` event, the server marks the payment successful, transitions the appointment from `pending` to `confirmed`, and writes a PDF invoice into `backend/invoices/`.
- For production deployments, register `https://<your-backend-domain>/verify-webhook` in your Razorpay Dashboard under Webhooks and subscribe to `payment.captured`.

---

## Future Improvements

- [ ] **Real-Time Client–Therapist Chat:** Implement authenticated, room-based messaging using **Socket.IO** with MongoDB message persistence so clients and therapists can communicate securely between sessions.
- [ ] **Subscription & Session Plans:** Add recurring therapy plans and multi-session packages powered by **Razorpay Subscriptions**, allowing clients to subscribe to monthly care tiers or bundled sessions.
- [ ] **Client Invoice Downloads:** Expose a dedicated endpoint to download generated PDF invoices directly from the booking confirmation screen.
- [ ] **Automated Email Notifications:** Integrate **Nodemailer** for booking confirmations, session reminders, and invoice delivery.
- [ ] **Automated Testing & CI:** Add unit and integration tests for scheduling slot calculations and webhook signature verification via GitHub Actions.

---

## License

This project is open-source and available under the [MIT License](LICENSE).
