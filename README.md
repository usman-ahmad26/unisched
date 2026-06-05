<<<<<<< HEAD
# UniSched — Smart University Office Appointment System

> **CSC-328 Software Engineering · Beaconhouse National University, Lahore**

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![MERN Stack](https://img.shields.io/badge/stack-MERN-green.svg)]()
[![Version](https://img.shields.io/badge/version-1.0.0-orange.svg)]()

UniSched is a production-ready, full-stack university appointment management system built on the MERN stack. It replaces traditional walk-in systems with smart priority queuing, automated reminders, role-based dashboards, and real-time analytics.

---

## Table of Contents

1. [Project Overview](#project-overview)
2. [Features](#features)
3. [Tech Stack](#tech-stack)
4. [Folder Structure](#folder-structure)
5. [Installation](#installation)
6. [Environment Setup](#environment-setup)
7. [API Documentation](#api-documentation)
8. [Queue Logic](#queue-logic)
9. [Screenshots](#screenshots)
10. [Team Members](#team-members)
11. [Future Improvements](#future-improvements)
12. [Conclusion](#conclusion)

---

## Project Overview

UniSched is built specifically for academic workflows at university level. Unlike generic tools like Google Calendar or Microsoft Bookings, UniSched handles:

- **Faculty office-hours** — structured slot management with blocking
- **Smart priority queuing** — final-year students, scholarship deadlines, and academic probation are served first
- **Automated reminders** — email 24 hours before, SMS 2 hours before
- **No-show detection** — automatic penalty tracking via cron job
- **Role-based dashboards** — Student, Faculty, Administrative Staff, Admin
- **Analytics** — peak hours, no-show rates, utilization, exportable CSV reports
- **Review system** — students and faculty can review completed appointments

### User Personas

**Zara Malik, Final-Year Student**
Books appointments with faculty without wasting time between classes. Needs priority access, automated reminders, and real-time queue visibility.

**Dr. Faisal Rehman, Associate Professor**
Manages student meeting requests without interruptions. Sets office-hour slots, approves/rejects bookings, tracks no-shows, and reviews weekly analytics.

---

## Features

### MVP (Implemented)

| Feature | Description |
|---|---|
| JWT Authentication | Secure login/register with role-based access control |
| Appointment Booking | 3-step booking flow: faculty → date/slot → confirm |
| Slot Management | Faculty creates, blocks, and bulk-creates office hours |
| Smart Queue | Priority scheduling (P1 Critical → P4 Standard) |
| Email Reminders | Nodemailer: 24h before appointment |
| SMS Reminders | Twilio: 2h before appointment |
| No-show Detection | Cron job auto-flags missed appointments every 15 min |
| Student Dashboard | Upcoming appointments, queue position, history |
| Faculty Dashboard | FullCalendar schedule, approve/reject panel |
| Admin Dashboard | User management, system analytics, audit logs |
| Review System | Post-appointment review for both student and faculty |
| Check-in | Students check in via app to confirm attendance |
| Analytics | Peak hours, no-show rates, utilization, department stats |
| CSV Export | Download full analytics report |
| Audit Logs | Every system action is logged with timestamp and user |

### Optional (Future)
- AI scheduling suggestions
- LMS integration (Moodle / Canvas)
- Chatbot assistant
- Predictive congestion alerts

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, Tailwind CSS, React Router v6 |
| Calendar | FullCalendar.js (timeGrid + dayGrid) |
| Charts | Chart.js + react-chartjs-2 |
| HTTP Client | Axios |
| Backend | Node.js + Express.js |
| Database | MongoDB + Mongoose ODM |
| Auth | JWT (jsonwebtoken) + bcryptjs |
| Email | Nodemailer (Gmail) |
| SMS | Twilio |
| Scheduler | node-cron |
| Validation | express-validator |
| Security | helmet, express-rate-limit |
| Deployment | Vercel (frontend), Render (backend), MongoDB Atlas |

---

## Folder Structure

```
unisched/
├── client/                        # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   └── shared/
│   │   │       └── DashboardLayout.jsx   # Sidebar + topbar layout
│   │   ├── context/
│   │   │   └── AuthContext.jsx           # JWT auth state + auto-logout
│   │   ├── pages/
│   │   │   ├── auth/                     # Login, Register
│   │   │   ├── student/                  # Dashboard, Book, History, Profile
│   │   │   ├── faculty/                  # Dashboard, Slots, Appointments, Analytics
│   │   │   └── admin/                    # Dashboard, Users, Analytics, Audit
│   │   ├── services/
│   │   │   └── api.js                    # Axios instance with interceptors
│   │   └── App.jsx                       # Routes + protected route guards
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   └── vercel.json
│
├── server/                        # Express.js backend
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── appointmentController.js      # Booking, queue, reviews
│   │   ├── slotController.js
│   │   ├── analyticsController.js
│   │   └── userController.js
│   ├── models/
│   │   ├── User.js                       # Priority level method
│   │   ├── Appointment.js                # Reviews sub-schema
│   │   ├── Slot.js
│   │   └── AuditLog.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── appointments.js
│   │   ├── slots.js
│   │   ├── analytics.js
│   │   └── users.js
│   ├── middleware/
│   │   └── auth.js                       # protect + authorize + generateToken
│   ├── services/
│   │   ├── emailService.js               # Booking confirm, reminders, no-show notice
│   │   ├── smsService.js                 # Twilio SMS
│   │   └── cronJobs.js                   # 24h email, 2h SMS, no-show detection
│   ├── .env.example
│   ├── render.yaml
│   └── server.js
│
├── docs/
├── screenshots/
├── .gitignore
├── package.json                   # Concurrent dev script
└── README.md
```

---

## Installation

### Prerequisites
- Node.js v18+
- MongoDB Atlas account (or local MongoDB)
- Git

### Step 1 — Clone the repository
```bash
git clone https://github.com/your-org/unisched-smart-scheduler.git
cd unisched-smart-scheduler
```

### Step 2 — Install all dependencies
```bash
# Root (concurrently)
npm install

# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### Step 3 — Configure environment variables
```bash
# Copy the example files
cp server/.env.example server/.env
cp client/.env.example client/.env
# Then fill in your real values (see Environment Setup below)
```

### Step 4 — Run in development
```bash
# From root — starts both frontend and backend
npm run dev

# OR separately:
cd server && npm run dev      # http://localhost:5000
cd client && npm run dev      # http://localhost:5173
```

### Step 5 — Build for production
```bash
cd client && npm run build
```

---

## Environment Setup

### `server/.env`

```env
PORT=5000
NODE_ENV=development

# MongoDB Atlas
MONGO_URI=mongodb+srv://<user>:<password>@cluster0.mongodb.net/unisched

# JWT — use a long random string in production
JWT_SECRET=unisched_super_secret_change_in_production
JWT_EXPIRES_IN=30m

# Gmail (use an App Password, not your real password)
EMAIL_USER=your.email@gmail.com
EMAIL_PASS=your_gmail_app_password

# Twilio SMS
TWILIO_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_TOKEN=your_auth_token
TWILIO_PHONE=+923001234567

# Google Calendar OAuth2 (optional)
GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_client_secret

# Frontend URL (for CORS)
CLIENT_URL=http://localhost:5173
```

### `client/.env`

```env
VITE_API_URL=http://localhost:5000/api
```

> **Important:** Never commit `.env` files. They are in `.gitignore`.

### Gmail App Password Setup
1. Go to Google Account → Security → 2-Step Verification → App Passwords
2. Create an app password for "Mail"
3. Use that 16-character password as `EMAIL_PASS`

---

## API Documentation

**Base URL:** `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <token>`

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ✗ | Register new user |
| POST | `/auth/login` | ✗ | Login and receive JWT |
| POST | `/auth/logout` | ✓ | Invalidate session |
| GET | `/auth/me` | ✓ | Get current user |
| PUT | `/auth/me` | ✓ | Update profile |

### Appointments

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/appointments` | All | List appointments (role-filtered) |
| POST | `/appointments` | Student | Book appointment |
| PUT | `/appointments/:id` | All | Update status |
| DELETE | `/appointments/:id` | Student, Admin | Cancel |
| GET | `/appointments/history` | All | Past appointments |
| GET | `/appointments/queue` | Student | Queue position |
| POST | `/appointments/:id/checkin` | Student | Check in |
| POST | `/appointments/:id/review` | Student, Faculty | Submit review |

### Slots

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| POST | `/slots` | Faculty, Admin | Create slot(s) |
| GET | `/slots` | All | List available slots |
| PUT | `/slots/:id` | Faculty, Admin | Update slot |
| PUT | `/slots/block/:id` | Faculty, Admin | Toggle block |
| DELETE | `/slots/:id` | Faculty, Admin | Delete slot |

### Analytics

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/analytics/overview` | All | Dashboard summary |
| GET | `/analytics/peak-hours` | Faculty, Admin | Peak booking hours |
| GET | `/analytics/no-show-rates` | Faculty, Admin | No-show statistics |
| GET | `/analytics/utilization` | Staff, Admin | Utilization rates |
| GET | `/analytics/audit-logs` | Admin | System audit trail |

### Users

| Method | Endpoint | Roles | Description |
|---|---|---|---|
| GET | `/users/faculty` | All | List faculty for booking |
| GET | `/users` | Admin, Staff | All users (paginated) |
| GET | `/users/:id` | Admin, Staff | Single user |
| PUT | `/users/:id` | Admin | Update role, flags, status |

---

## Queue Logic

UniSched implements a **priority-first, FIFO-second** scheduling algorithm.

| Priority | Category | Trigger |
|---|---|---|
| P1 — Critical | Scholarship deadlines | `scholarshipDeadline: true` on user |
| P2 — High | Final-year students | `finalYearStatus: true` on user |
| P3 — Elevated | Academic probation | `academicProbation: true` on user |
| P4 — Standard | All other students | Default |

Appointments are sorted: **priority ascending**, then **booking time ascending**.

**No-show rule:** If a student does not check in within 10 minutes of their slot start time, the cron job marks the appointment as `no-show`, increments `noShowCount` on the user, and sends a penalty email. Repeated no-shows do not affect priority level automatically but are visible to admins who can manually adjust flags.

---

## Screenshots

> Add real screenshots to the `/screenshots` folder after running the app.

| Screen | Description |
|---|---|
| `login.png` | Login page with demo account buttons |
| `student-dashboard.png` | Upcoming appointments, stats, quick actions |
| `book-appointment.png` | 3-step booking wizard |
| `faculty-dashboard.png` | FullCalendar schedule + pending approvals panel |
| `manage-slots.png` | Slot creation, bulk week generator, block/unblock |
| `admin-dashboard.png` | KPI cards, department doughnut, recent bookings |
| `analytics.png` | Peak hours bar chart, status breakdown, no-show table |
| `audit-logs.png` | Timestamped system activity with expandable details |

---

## Team Members

| Name | Student ID | Role |
|---|---|---|
| Usman Ahmad | F2025-0893 | Full-Stack Lead / Project Manager |
| Muhammad Arsal | F2024-0708 | Frontend Developer |
| Muhammad Mustafa Ali | F2024-0706 | Backend & Database |
| Ahmed Hunbal | F2024-0134 | UI/UX & Testing |
| Daniyal Khan | F2024-0792 | DevOps & Deployment |

---

## Deployment

### Frontend → Vercel
1. Push `client/` to GitHub
2. Import project in [vercel.com](https://vercel.com)
3. Set `VITE_API_URL=https://your-backend.onrender.com/api`
4. Deploy

### Backend → Render
1. Push `server/` to GitHub
2. Create a new **Web Service** on [render.com](https://render.com)
3. Build command: `npm install`  |  Start command: `node server.js`
4. Add all environment variables from `server/.env`
5. Deploy

### Database → MongoDB Atlas
1. Create a free M0 cluster at [cloud.mongodb.com](https://cloud.mongodb.com)
2. Create a database user
3. Whitelist IP `0.0.0.0/0` (all) for Render
4. Copy the connection string to `MONGO_URI`

---

## Future Improvements

1. **AI Scheduling Suggestions** — ML model recommending optimal booking slots based on historical patterns and student load
2. **Mobile App** — React Native companion for iOS and Android
3. **LMS Integration** — Sync with Moodle, Canvas, or Blackboard for course-linked bookings
4. **Biometric Check-in** — Face recognition or fingerprint confirmation of student arrival
5. **Multi-Campus Support** — University networks with shared scheduling across campuses
6. **Predictive No-show** — Predict likely no-shows and auto-backfill from waiting list
7. **Google Calendar Sync** — Full OAuth2 two-way calendar synchronization
8. **ERP Integration** — Connect to university student information systems

---

## Conclusion

UniSched is a scalable, university-focused scheduling ecosystem designed specifically for academic workflows. Unlike generic scheduling systems, it prioritizes educational use cases — faculty office-hours, queue optimization, student prioritization, analytics, and secure university authentication.

The MERN-based architecture provides a strong foundation for both semester submission and real-world deployment. With its modular design, role-based access control, extensible REST API, and automated background services, UniSched is ready to grow into a full university management platform.

---

> **Course:** CSC-328 Software Engineering · **Instructor:** Huda Sarfraz  
> **Institution:** Beaconhouse National University, Lahore · **Semester:** Spring 2026  
> **Tools used:** React, Node.js, MongoDB, ChatGPT (feature enlisting), Claude (development)
=======
# unisched
Queue based appointment booking system , which prioritizes students who are: in their final year, on scholarship deadlines, or probation. Integrates Nodemailers API to send automated reminders to both student and staff on confirmation or cancellation of their bookings. Integrates Thunderclient for user authentication and registration.
>>>>>>> 94d67a863198b9ec6e4499bc816dd8dae5d47600
