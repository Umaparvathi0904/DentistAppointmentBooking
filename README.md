# Aranya Dental Studio — Appointment Booking System

A full-stack MERN dental clinic appointment booking and receptionist schedule management platform with database-level double-booking prevention, `Asia/Kolkata` timezone-consistent slot generation, and an editorial healthcare interface.

---

## 1. Project Overview

Aranya Dental Studio replaces manual phone-register scheduling for a clinic with 2 dentists and 1 receptionist. Patients can select a dentist, choose a date within a 14-day window, view real-time available 30-minute consultation slots, and book online. Receptionists have a dedicated daily schedule desk to monitor appointments in chronological order and release slots upon cancellation.

---

## 2. Features

- **Dynamic 30-Minute Slot Generation**: Automatically generates 12 daily slots across Morning (`10:00 AM – 1:00 PM`) and Evening (`4:00 PM – 7:00 PM`) sessions while excluding the `1:00 PM – 4:00 PM` lunch break.
- **Per-Dentist Working Schedules**: Each dentist has independently configurable working days (`MONDAY`–`SUNDAY`) and session hours.
- **Clinic-Local Timezone (`Asia/Kolkata`)**: All date boundaries (today through +14 days) and same-day past-slot cutoffs are enforced against `Asia/Kolkata` on the backend.
- **Database-Level Concurrency Protection**: Uses a MongoDB partial unique index on `{ dentistId, appointmentDate, startTime }` where `status: 'BOOKED'` to prevent simultaneous double-booking (`E11000` → `409 Conflict`), while allowing cancelled slots to be booked again.
- **Patient Accounts & Personal Dashboard**: Secure patient signup/login with bcrypt password hashing, short-lived in-memory JWT access tokens, rotating `HttpOnly` refresh-token cookies, personal appointment summary (`Upcoming`, `Past`, `Cancelled`), self-service cancellation for eligible appointments, and profile editing.
- **Receptionist Portal (`/reception`)**: Filter daily appointments by dentist and date, view chronological rows, confirm cancellations via an accessible modal, and immediately reopen cancelled slots. Legacy appointments without a `userId` remain fully visible to receptionists.
- **Production Security**: Helmet HTTP headers, strict origin-based CORS with `credentials: true`, CSRF header & origin checks on cookie-auth routes, API/auth/booking rate limiting, NoSQL operator sanitization, centralized error handling (no stack traces in production), and extensible RBAC (`PATIENT` vs `RECEPTIONIST`).

---

## 3. Technology Stack

- **Frontend**: React 18, Vite, JavaScript, React Router DOM, Axios, CSS3 (modular), Lucide React
- **Backend**: Node.js, Express.js, Mongoose (REST API, MVC + Services architecture)
- **Database**: MongoDB Atlas (`MONGODB_URI`)
- **Testing**: Node.js built-in test runner (`node:test`), `node:assert`, Supertest
- **Deployment Targets**: Vercel (Frontend), Render (Backend), MongoDB Atlas (Database)

---

## 4. Folder Structure

```text
dental-clinic/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/
│   │   │   │   ├── ProtectedRoute.jsx
│   │   │   │   └── RoleProtectedRoute.jsx
│   │   │   ├── booking/
│   │   │   │   ├── BookingConfirmation.jsx
│   │   │   │   ├── BookingSummary.jsx
│   │   │   │   ├── DateSelector.jsx
│   │   │   │   ├── DentistSelector.jsx
│   │   │   │   ├── PatientDetailsForm.jsx
│   │   │   │   ├── SlotSelector.jsx
│   │   │   │   └── StepIndicator.jsx
│   │   │   ├── common/
│   │   │   │   ├── ConfirmDialog.jsx
│   │   │   │   ├── ConfirmationModal.jsx
│   │   │   │   ├── Footer.jsx
│   │   │   │   ├── Header.jsx
│   │   │   │   └── StateFeedback.jsx
│   │   │   ├── patient/
│   │   │   │   ├── AppointmentCard.jsx
│   │   │   │   └── PatientNavbar.jsx
│   │   │   └── receptionist/
│   │   │       ├── AppointmentList.jsx
│   │   │       ├── ScheduleControls.jsx
│   │   │       └── StaffAccessGate.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── hooks/
│   │   │   └── useDentists.js
│   │   ├── pages/
│   │   │   ├── BookingPage.jsx
│   │   │   ├── LandingPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   ├── PatientDashboardPage.jsx
│   │   │   ├── ProfilePage.jsx
│   │   │   ├── ReceptionPage.jsx
│   │   │   └── SignupPage.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── styles/
│   │   │   └── global.css
│   │   ├── utils/
│   │   │   └── dateFormat.js
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── tests/
│   │   └── dateFormat.test.js
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vercel.json
│   └── vite.config.js
│
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   ├── dentistController.js
│   │   └── patientController.js
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── csrfMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── sanitizeMiddleware.js
│   │   └── validationMiddleware.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Dentist.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   ├── dentistRoutes.js
│   │   └── patientRoutes.js
│   ├── scripts/
│   │   └── seedDentists.js
│   ├── services/
│   │   ├── authService.js
│   │   ├── availabilityService.js
│   │   ├── bookingService.js
│   │   └── patientService.js
│   ├── tests/
│   │   ├── helpers/inMemoryModels.js
│   │   ├── api.test.js
│   │   ├── auth.test.js
│   │   ├── availability.test.js
│   │   ├── booking.test.js
│   │   ├── cancellation.test.js
│   │   └── patient.test.js
│   ├── utils/
│   │   ├── AppError.js
│   │   ├── dateUtils.js
│   │   ├── slotUtils.js
│   │   └── tokenUtils.js
│   ├── validators/
│   │   ├── appointmentValidator.js
│   │   └── authValidator.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
│
├── .gitignore
├── render.yaml
└── README.md
```

---

## 5. Database Schema

### `Dentist` (`dentists` collection)

- `name`: String (required)
- `specialization`: String (required)
- `experience`: Number (years, min 0)
- `image`: String
- `bio`: String
- `workingDays`: Array of uppercase weekdays (`MONDAY`–`SUNDAY`)
- `workingHours`: `{ morning: { start: "10:00", end: "13:00" }, evening: { start: "16:00", end: "19:00" } }`
- `isActive`: Boolean (default `true`)
- `createdAt`, `updatedAt`: Date

### `User` (`users` collection)

- `name`: String (2–100 chars, required)
- `email`: String (unique lowercase index `unique_user_email`, required)
- `phone`: String (10-digit Indian mobile `/^[6-9]\d{9}$/`, required)
- `password`: String (bcrypt hashed, `select: false`, required)
- `role`: `'PATIENT' | 'RECEPTIONIST'` (default `'PATIENT'`; public signup enforces `'PATIENT'`)
- `isActive`: Boolean (default `true`)
- `refreshTokens`: Array of `{ tokenHash, expiresAt, createdAt }` (`select: false`, capped at 5 sessions)
- `createdAt`, `updatedAt`: Date

### `Appointment` (`appointments` collection)

- `userId`: ObjectId (ref `User`, optional/`null` for backward compatibility with legacy bookings)
- `dentistId`: ObjectId (ref `Dentist`, required)
- `patientName`: String (2–100 chars, required)
- `phone`: String (10-digit Indian mobile `/^[6-9]\d{9}$/`, required)
- `reason`: String (2–300 chars, required)
- `appointmentDate`: String (`YYYY-MM-DD`, Asia/Kolkata, required)
- `startTime`: String (`HH:mm`, required)
- `endTime`: String (`HH:mm`, computed on backend, required)
- `status`: `'BOOKED' | 'CANCELLED'` (default `'BOOKED'`)
- `createdAt`, `updatedAt`: Date

**Indexes on `appointments`:**
- Query index: `{ dentistId: 1, appointmentDate: 1, status: 1, startTime: 1 }`
- Patient history index: `{ userId: 1, appointmentDate: -1, startTime: -1 }`
- Partial unique index (`unique_active_appointment_slot`):
  ```js
  { dentistId: 1, appointmentDate: 1, startTime: 1 }
  // unique: true, partialFilterExpression: { status: 'BOOKED' }
  ```

**Legacy Appointment Migration Strategy:**
Historical appointments created prior to patient accounts have `userId: null` and remain intact and visible to receptionists. They are never auto-claimed by phone/email at signup (which could leak another person's visit if a phone number changed hands). If a clinic later wants to link legacy records, run an audited staff script or OTP-verified phone-claim endpoint that checks `phone` + verified SMS OTP before setting `userId`.

---

## 6. API Documentation

Base URL: `http://localhost:5000/api`

### 1. `GET /api/dentists`
Retrieves all active dentists.

**Response (`200 OK`):**
```json
{
  "success": true,
  "count": 2,
  "dentists": [
    {
      "_id": "67601234abcd5678ef901234",
      "name": "Dr. Ananya Deshmukh",
      "specialization": "Prosthodontics & Aesthetic Dentistry",
      "experience": 11,
      "workingDays": ["MONDAY", "TUESDAY", "THURSDAY", "FRIDAY", "SATURDAY"],
      "isActive": true
    }
  ]
}
```

### 2. `GET /api/appointments/availability?dentistId=<id>&date=YYYY-MM-DD`
Generates slots dynamically, excludes booked slots and past slots (for today in `Asia/Kolkata`), and checks working days.

**Response (`200 OK` - Working Day):**
```json
{
  "success": true,
  "date": "2026-12-17",
  "dentistId": "67601234abcd5678ef901234",
  "workingDay": true,
  "availableSlots": ["10:00", "10:30", "11:00", "16:00"],
  "slots": [
    { "startTime": "10:00", "endTime": "10:30", "session": "morning", "available": true, "status": "AVAILABLE" }
  ],
  "message": "Available slots retrieved successfully"
}
```

**Response (`200 OK` - Non-Working Day):**
```json
{
  "success": true,
  "date": "2026-12-16",
  "dentistId": "67601234abcd5678ef901234",
  "workingDay": false,
  "availableSlots": [],
  "slots": [],
  "message": "This dentist is not available on the selected day."
}
```

### 3. `POST /api/appointments`
Validates patient info, date window (0–14 days), working day, valid slot, and creates a `BOOKED` record protected by the MongoDB partial unique index.

**Request:**
```json
{
  "dentistId": "67601234abcd5678ef901234",
  "patientName": "Aarav Sharma",
  "phone": "9876543210",
  "reason": "Routine dental checkup",
  "appointmentDate": "2026-12-17",
  "startTime": "10:30"
}
```

**Response (`201 Created`):**
```json
{
  "success": true,
  "message": "Appointment booked successfully.",
  "appointment": {
    "_id": "67609999abcd5678ef909999",
    "dentistId": "67601234abcd5678ef901234",
    "patientName": "Aarav Sharma",
    "phone": "9876543210",
    "reason": "Routine dental checkup",
    "appointmentDate": "2026-12-17",
    "startTime": "10:30",
    "endTime": "11:00",
    "status": "BOOKED"
  }
}
```
Error codes: `400` invalid input/date/slot, `404` unavailable dentist, `409` slot already booked.

### 4. `GET /api/appointments/day?dentistId=<id>&date=YYYY-MM-DD`
*(Protected by `requireStaffAuth`)* Retrieves chronological appointments for the receptionist view (excludes `CANCELLED` by default; pass `includeCancelled=true` to include them).

**Headers (when `STAFF_ACCESS_KEY` is configured):**
`x-staff-key: <STAFF_ACCESS_KEY>` (or `Authorization: Bearer <STAFF_ACCESS_KEY>`)

**Response (`200 OK`):**
```json
{
  "success": true,
  "date": "2026-12-17",
  "dentistId": "67601234abcd5678ef901234",
  "dentistName": "Dr. Ananya Deshmukh",
  "count": 1,
  "appointments": [
    {
      "_id": "67609999abcd5678ef909999",
      "patientName": "Aarav Sharma",
      "phone": "9876543210",
      "reason": "Routine dental checkup",
      "startTime": "10:30",
      "endTime": "11:00",
      "status": "BOOKED"
    }
  ],
  "message": "Daily schedule retrieved successfully."
}
```

### 5. `PATCH /api/appointments/:id/cancel`
*(Protected by `requireStaffAuth`)* Atomically transitions an appointment from `BOOKED` to `CANCELLED`, immediately reopening the slot. Rejects already-cancelled appointments with `409 Conflict`.

**Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Appointment cancelled successfully. The slot is now available again.",
  "appointment": {
    "_id": "67609999abcd5678ef909999",
    "status": "CANCELLED"
  }
}
```

### Patient Authentication & Portal Endpoints
- `POST /api/auth/signup`: Registers a `PATIENT`, hashes password, issues short-lived access token + `HttpOnly` refresh cookie.
- `POST /api/auth/login`: Authenticates patient email/password and rotates refresh session.
- `POST /api/auth/refresh`: *(CSRF-protected)* Rotates `HttpOnly` refresh cookie and issues a fresh JWT access token.
- `POST /api/auth/logout`: *(CSRF-protected)* Revokes the active refresh token hash and clears cookie.
- `GET /api/auth/me`: *(Patient JWT)* Returns authenticated patient profile.
- `GET /api/users/me/appointments`: *(Patient JWT)* Returns `{ summary, upcoming, past, cancelled }` scoped strictly to `req.user._id`.
- `GET /api/users/me/appointments/:id`: *(Patient JWT)* Returns a single owned appointment (`404` for non-owned records).
- `PATCH /api/users/me/appointments/:id/cancel`: *(Patient JWT)* Atomically cancels an eligible upcoming owned appointment (`BOOKED` -> `CANCELLED`) and reopens the slot.
- `GET /api/users/me/profile` / `PATCH /api/users/me/profile`: *(Patient JWT)* Reads or updates `name` and `phone` (rejects privileged fields).

### Utility Endpoints
- `GET /api/health`: Returns service health, DB connection state, and clinic timezone.
- `GET /api/staff/verify`: Verifies staff access key when `STAFF_ACCESS_KEY` is enabled.

---

## 7. Environment Variable Configuration

### Backend (`backend/.env`)
Copy `backend/.env.example` to `backend/.env`:
```env
PORT=5000
MONGODB_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/dental_clinic?retryWrites=true&w=majority
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
CLINIC_TIMEZONE=Asia/Kolkata
STAFF_ACCESS_KEY=
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
JWT_ACCESS_EXPIRES_IN=15m
```
> **Note on Production Secrets**: In `production`, `STAFF_ACCESS_KEY` and `JWT_ACCESS_SECRET` **must** be set (plus `JWT_REFRESH_SECRET` for HMAC hashing refresh tokens); the backend fails closed if omitted.

### Frontend (`frontend/.env`)
Copy `frontend/.env.example` to `frontend/.env`:
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 8. MongoDB Atlas Setup

1. Create a free or dedicated cluster in [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, create a database user with `readWrite` permission on the `dental_clinic` database.
3. Under **Network Access**, allow your development IP (and Render's outbound IPs or `0.0.0.0/0` with strong credentials for Render free tier).
4. Copy the Node.js connection string into `backend/.env` as `MONGODB_URI`.
5. Indexes (`unique_active_appointment_slot` and query indexes) are automatically synchronized at startup via `connectDB()`.

---

## 9. Local Installation Instructions

```bash
# 1. Install backend dependencies
cd backend
npm install

# 2. Install frontend dependencies
cd ../frontend
npm install
```

---

## 10. How to Seed the Two Dentists

Ensure `backend/.env` has a valid `MONGODB_URI`, then run:

```bash
cd backend
npm run seed
```

This idempotently inserts:
- **Dr. Ananya Deshmukh** (Prosthodontics & Aesthetic Dentistry, 11 yrs, Mon/Tue/Thu/Fri/Sat)
- **Dr. Kabir Malhotra** (Endodontics & Implantology, 9 yrs, Mon/Tue/Wed/Fri/Sat)

---

## 11. How to Run the Frontend

```bash
cd frontend
npm run dev
```
The React app runs at `http://localhost:5173`.

---

## 12. How to Run the Backend

```bash
cd backend
npm run dev
```
The Express API runs at `http://localhost:5000`.

---

## 13. How to Run Tests

Backend tests run in isolation without touching production data:

```bash
cd backend
npm test
```

Covers:
- Dynamic 12-slot generation & lunch break exclusion
- Working vs non-working day availability
- `Asia/Kolkata` past-slot filtering and 14-day booking window bounds
- Phone, date, and slot validation
- Concurrent double-booking (`Promise.allSettled`) resolving to 1 success + 1 `409 Conflict`
- Atomic cancellation, duplicate cancellation rejection, and slot reopening
- HTTP route validation, NoSQL key sanitization, and staff authorization middleware

To verify frontend unit tests and production bundle:
```bash
cd frontend
npm test
npm run build
```

---

## 14. Vercel Deployment (Frontend)

1. Import the repository in **Vercel** and set the **Root Directory** to `frontend`.
2. Framework preset: **Vite** (`npm run build`, output directory `dist`).
3. Add environment variable:
   - `VITE_API_BASE_URL` = `https://<your-render-backend>.onrender.com/api`
4. `frontend/vercel.json` is preconfigured with SPA rewrites so refreshing `/reception` works cleanly.

---

## 15. Render Deployment (Backend)

1. Create a new **Web Service** in **Render** (or use `render.yaml` Blueprint) with **Root Directory** set to `backend`.
2. Build Command: `npm install`
3. Start Command: `npm start`
4. Health Check Path: `/api/health`
5. Configure environment variables:
   - `NODE_ENV=production`
   - `CLINIC_TIMEZONE=Asia/Kolkata`
   - `MONGODB_URI=<your-atlas-connection-string>`
   - `FRONTEND_URL=https://<your-vercel-app>.vercel.app`
   - `STAFF_ACCESS_KEY=<strong-random-receptionist-passkey>`
   - `JWT_ACCESS_SECRET=<strong-random-jwt-secret>`
   - `JWT_REFRESH_SECRET=<strong-random-refresh-secret>`
   - `JWT_ACCESS_EXPIRES_IN=15m`
6. After the first deploy, run `npm run seed` via Render Shell (or locally pointing `MONGODB_URI` to Atlas) to seed the dentists.
7. Cross-origin cookie note: In `production` (`NODE_ENV=production`), refresh cookies are issued with `HttpOnly; Secure; SameSite=None` so HTTPS Vercel ↔ Render requests authenticate cleanly.

---

## 16. Known Limitations

- Staff authentication uses a shared `STAFF_ACCESS_KEY` rather than individual staff accounts/JWTs (designed in `authMiddleware.js` so full RBAC/JWT can drop in without restructuring).
- Automated backend tests use an in-memory index-enforcing harness (`tests/helpers/inMemoryModels.js`) rather than spinning up a live MongoDB binary so tests run cleanly in offline/CI environments.
- Historical appointments booked before patient authentication have `userId: null` and remain managed through the receptionist portal rather than being auto-linked without phone OTP verification.

---

## 17. Future Enhancements

- Individual receptionist/admin accounts with JWT login & role-based permissions
- Dentist leave dates & clinic holiday overrides
- SMS / WhatsApp appointment confirmations and reminders
- Appointment rescheduling and patient visit history
- Multi-branch clinic support
