# LOFA Business OS — Full Build

A complete Business Management SaaS: Auth, Dashboard, Clients, Projects, Tasks, Employees, Invoices (with PDF + GST + payments), Expenses, Analytics, AI Business Assistant (Gemini), Calendar & Reminders, Notifications, File Management (Cloudinary), Reports (PDF), and Settings.

## Stack

- **Frontend:** React + Vite, Tailwind CSS, React Router, Axios, Chart.js, Framer Motion, lucide-react
- **Backend:** Node.js, Express
- **Database:** MongoDB (Atlas or local via Compass)
- **Auth:** JWT + bcryptjs
- **Email:** Nodemailer (Gmail App Password)
- **AI:** Google Gemini API (`@google/generative-ai`)
- **Files:** Multer + Cloudinary
- **PDF:** PDFKit (invoices + reports)
- **Reminders:** node-cron (daily deadline/overdue-invoice sweep)

## Modules included

| Module | Backend | Frontend |
|---|---|---|
| Auth (register/login/forgot/reset) | ✅ | ✅ |
| Dashboard (live revenue/expense/profit) | ✅ | ✅ |
| Clients (CRUD, search, notes, history) | ✅ | ✅ |
| Projects (CRUD, progress, priority) | ✅ | ✅ |
| Tasks (Kanban board) | ✅ | ✅ |
| Employees (CRUD, department/salary) | ✅ | ✅ |
| Invoices (line items, GST, PDF, payments) | ✅ | ✅ |
| Expenses (feeds dashboard profit calc) | ✅ | ✅ |
| Analytics (revenue/expense trend, growth, breakdowns) | ✅ | ✅ |
| AI Assistant (advice, health score, client risk) | ✅ | ✅ |
| Calendar & Reminders | ✅ | ✅ |
| Notifications (in-app bell + daily cron) | ✅ | ✅ |
| File Management (client docs, project files) | ✅ | ✅ |
| Reports (PDF: clients/projects/revenue/analytics) | ✅ | ✅ |
| Settings (profile, password, notif prefs) | ✅ | ✅ |

## Project structure

```
lofa-business-os/
├── server/
│   ├── config/       db, cloudinary, gemini
│   ├── models/       User, Client, Project, Task, Employee, Invoice, Payment,
│   │                 Expense, Notification, FileUpload, Event, AiInsight
│   ├── controllers/  one per resource
│   ├── routes/       one per resource
│   ├── middleware/   auth, error handling, multer upload
│   ├── services/      reminderCron.js (node-cron daily job)
│   ├── utils/         token, async handler, email, PDF generators
│   └── server.js
└── client/
    └── src/
        ├── components/  Sidebar, Navbar, NotificationBell, FileManager, StatCard, Loader, ProtectedRoute
        ├── layouts/      AuthLayout, DashboardLayout
        ├── pages/        one per module (16 pages)
        ├── services/     one Axios service file per resource
        └── context/      AuthContext
```

## Local setup

### 1. Backend

```bash
cd server
npm install
cp .env.example .env
# fill in MONGO_URI, JWT_SECRET, EMAIL_USER/PASS, CLOUDINARY_*, GEMINI_API_KEY
npm run dev
```

Backend runs on `http://localhost:5000`. Health check: `GET /api/health`.

### 2. Frontend

```bash
cd client
npm install
cp .env.example .env
# VITE_API_URL=http://localhost:5000/api
npm run dev
```

Frontend runs on `http://localhost:5173`.

### 3. Getting your free API keys

- **MongoDB Atlas:** create a free cluster, copy the connection string into `MONGO_URI`.
- **Gmail App Password:** enable 2-Step Verification → Google Account → Security → App Passwords → use the 16-char password as `EMAIL_PASS`.
- **Cloudinary:** free tier at cloudinary.com → Dashboard gives you `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
- **Google Gemini:** free tier key from Google AI Studio (aistudio.google.com) → `GEMINI_API_KEY`. Powers the AI Assistant module (advice, health score, client risk analysis).

## Deployment

- **Frontend → Vercel:** import the `client` folder as project root, framework preset "Vite", set `VITE_API_URL` to your deployed backend URL.
- **Backend → Render:** new Web Service pointing at the `server` folder, build command `npm install`, start command `npm start`, add all `.env` variables in the Render dashboard, set `CLIENT_URL` to your Vercel URL (for CORS).
- **Database → MongoDB Atlas:** whitelist Render's IP (or `0.0.0.0/0`) in Atlas Network Access.

Render's free tier spins down on inactivity — the node-cron reminder job only fires while the service is awake, so for reliable daily reminders on a free plan, consider an external cron ping (e.g. cron-job.org) hitting `/api/health` to keep it warm, or upgrade to a paid Render instance.

## Notes on what's real vs. what you configure

- Everything here is real, working code — no mocked endpoints. Nothing will function until you supply your own MongoDB URI, JWT secret, Gmail app password, Cloudinary keys, and Gemini key in `.env`.
- Dashboard revenue/expenses/profit are computed live from paid Invoices and Expenses — create a few of each to see real numbers.
- AI Assistant calls the actual Gemini API and will error clearly if `GEMINI_API_KEY` is missing or invalid — it's not simulated.
- File uploads go to your real Cloudinary account under the `lofa-business-os/` folder prefix.

## Suggested next steps

- Add role-based UI (the `role` field on User is ready for admin/manager/employee permission gating).
- Add a proper calendar grid view (current Calendar page is a clean list view grouped by day — swap in a library like `react-big-calendar` if you want a month grid).
- Persist notification preferences from Settings to a backend field instead of local-only state.

---

## Loophole fixes (architecture hardening pass)

A logic/security review surfaced 14 issues; here's what changed and how each is addressed now.

| # | Issue | Fix |
|---|---|---|
| 1 | Role field existed but nothing enforced it | `authorize("admin","manager")` now guards deletes, employee/invoice writes, business settings, and attendance marking. Everyone can still view. |
| 2 | No multi-tenancy — every login was its own data silo | New `Organization` model is now the real tenant boundary. Registering creates an organization (you become its admin); `/api/auth/invite` lets admins/managers invite teammates who join the **same** organization and see the same data, scoped by role. |
| 3 | Invoice numbers could be reused after delete | Replaced count-based numbering with an atomic per-organization `Counter` model — numbers are gap-free and never reused, even after deletion. Uniqueness is now `(organization, invoiceNumber)`, so two different businesses no longer collide on "INV-2026-0001". |
| 4 | Overpayment silently accepted; no partial-payment tracking | `recordPayment` now rejects any payment exceeding the remaining balance, tracks `amountPaid` on the invoice, and introduces a `Partial` status distinct from `Paid`. |
| 5 | Deleting a Client/Project/Employee orphaned related records | Client/Project deletes are **blocked** if linked Invoices exist (financial integrity). Project delete cascades Tasks/Events. Employee delete cascades Attendance and unassigns their Tasks. Invoice delete cascades its Payments. |
| 6 | Salary calculated on calendar days, not working days | Per-day rate is now `salary ÷ working days in month` (Sundays excluded), not raw calendar days. |
| 7 | Unmarked attendance silently produced near-zero salary | Summary now returns `unmarkedWorkingDays` and `isIncomplete` so the UI can warn when a month isn't fully marked yet. |
| 8 | AI JSON parsing had no fallback | `askGeminiJSON` retries once with a stricter prompt on malformed output before surfacing a clear 502 error instead of a raw crash. |
| 9 | No pagination anywhere | Clients, Projects, Tasks, Invoices, Employees, Expenses now accept `?page=&limit=` and return a `pagination` object; sane defaults keep existing frontend calls working unchanged. |
| 10 | Search input passed unescaped into `$regex` | Added `escapeRegex()`, applied to Client/Employee search. |
| 11 | No validation floor on money fields | Added `min` validators (salary, expense amount, invoice item rate/qty, project budget, payment amount) plus explicit positive-amount checks in controllers. |
| 12 | Cron reminders could duplicate on restart | Notifications now carry a `dedupeKey` (entity + date); the cron checks for an existing one before creating a duplicate. |
| 13 | JWT stored in localStorage (XSS-exposed) | Auth token is now set as an **httpOnly cookie** (`sendTokenResponse`/`clearTokenCookie`). Frontend axios uses `withCredentials: true`. Bearer-header auth is still supported as a fallback for non-browser API clients. |
| 14 | `express-validator` installed but unused | Register/login/forgot-password now run through real validation middleware (`utils/validation.js`) instead of manual `if` checks. |

### What this means for you day-to-day

- **Team accounts:** Settings → Team Members (admin/manager only) → invite by email + role. They get a `/join/:token` link, set a password, and land in your exact workspace.
- **Business details moved**: they now live on the Organization (Settings → Business/Enterprise Details), shared by the whole team, not per-user. Only admin/manager can edit them.
- **Invoice/report PDFs** pull business branding from the Organization automatically — set it once, every teammate's invoices use it.
- **Cookies require `CLIENT_URL` to be correct** in `server/.env` (CORS is now credential-aware) and, in production, both frontend and backend should be served over HTTPS for the `secure` cookie flag to work.

---

## Second hardening pass (role-based access + team management)

| # | Issue | Fix |
|---|---|---|
| 1 | Backend reads had no role check — only the UI hid pages | Clients, Projects, Employees, Invoices, Expenses, Analytics, Reports, AI Assistant, Dashboard, Calendar, and the company-wide Tasks list are now `authorize("admin","manager")` at the **route** level, not just hidden in the React UI. |
| 2 | `/api/attendance/:employeeId` leaked any coworker's attendance/salary | Entire admin attendance router is now admin/manager-only; employees use `/api/portal/my-attendance` for their own records. |
| 3 | A manager could invite someone as "admin" | `inviteTeamMember` now blocks managers from granting the admin role. |
| 4 | Employees could self-mark attendance for any date, including the future | Self-marking is restricted to today or the last 2 days. |
| 5 | No way to see/manage the team roster or revoke access | Added `GET /api/auth/team`, role change, and deactivate/reactivate endpoints (Settings → Team Roster). Can't demote/deactivate the last remaining admin or deactivate yourself. |
| 6 | Employee.email and their login email could drift apart | Editing an employee's email now updates their linked login automatically (with a uniqueness check). |
| 7 | A failed Employee creation after login creation left an orphaned User | Rolled back: if Employee creation fails, the just-created login is deleted too. |
| 8 | Auto progress-sync silently overwrote manual progress edits | Projects now have a `progressMode`: manually setting progress switches to `"manual"` (task changes won't touch it); a "Switch to auto" button restores task-driven tracking. |
| 9 | Stolen JWT cookie stayed valid until natural expiry, even after logout | Added `tokenVersion` on User; bumped on password change/reset and via a new **"Log out of all devices"** button (Settings), instantly invalidating every existing session. Deactivated accounts are also rejected immediately. |
| 10 | Re-inviting the same email left two valid invite links | Sending a new invite now supersedes (deletes) any previous pending invite for that email. |

---

## Task comments + Attendance dashboard + Employee reports (this update)

**Task board (Kanban)**
- Statuses renamed for clarity/consistency with Projects: **Pending / In Progress / Completed** (was "To Do / In Progress / Done")
- Every task now has a **Comments thread** (message icon on each card, with an unread-style count badge). Admin/manager and the assigned employee can both post comments on the same task — e.g. employee asks a doubt, admin replies, right on the task.
- Employees can only comment on tasks assigned to them; admins/managers can comment on any task.

**Admin Dashboard**
- New "Attendance Overview - This Month" table: every active employee's **present days so far**, **salary earned up to today** (based on working days elapsed, Sundays excluded), and their **full month base salary** side by side.
- "Download Report" button generates a PDF (`/api/reports/attendance`) with the same breakdown for every employee, for the whole month.

**Employee Portal**
- Two new download buttons: **Task Report** (their assigned tasks grouped by project/status as a PDF) and **Salary Report** (their own attendance + calculated salary breakdown as a PDF for the current month).

### Files touched
- `server/models/Task.js` — added `comments[]`, renamed status enum
- `server/controllers/taskController.js` — added `addTaskComment`
- `server/controllers/employeePortalController.js` — added `addMyTaskComment`, `downloadMySalaryReport`, `downloadMyTaskReport`
- `server/controllers/attendanceController.js` — added `getDashboardAttendanceSummary`
- `server/controllers/reportController.js` — added `getAttendanceReport`
- `server/routes/taskRoutes.js`, `employeePortalRoutes.js`, `attendanceRoutes.js`, `reportRoutes.js` — new endpoints wired in
- `client/src/components/TaskCommentsModal.jsx` — new shared comment-thread modal
- `client/src/pages/Tasks.jsx`, `EmployeePortal.jsx` — renamed statuses, comment button/badge, report buttons
- `client/src/pages/Dashboard.jsx` — Attendance Overview table + report download
- `client/src/services/taskService.js`, `employeePortalService.js`, `attendanceService.js`, `reportService.js` — new API calls
