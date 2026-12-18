# Taskboard

A full-stack, mission-control style task management web application built with React 18, Express.js, and MongoDB. Manage personal tasks across a three-column board with JWT cookie authentication, deadline urgency indicators, optimistic UI updates, and automatic syncing.

## Features

- **Cookie-based authentication:** Register, login, logout, and automatic session restoration (`GET /api/auth/me`) using HTTP-only JWT cookies (never stored in `localStorage`).
- **Task CRUD & ownership isolation:** Create, read, update, and delete tasks. Every task belongs to its creator, and every query is scoped by the authenticated user's ID.
- **Three-column board view:** Organize tasks across **To do**, **In progress**, and **Done** with quick-action buttons (`Start`, `Mark done`, `Reopen`), **Edit**, and **Delete** (with inline `"Delete this task?"` confirmation).
- **Deadline tracking:** Relative deadline labels such as `Overdue by 2 days`, `Due today`, and `Due tomorrow`, paired with glowing left-edge urgency accents (red for overdue, amber for due within 3 days, cyan for later, green for done).
- **Optimistic & live updates:** Status changes update immediately in the UI and roll back if the server request fails. Tasks automatically refetch every 20 seconds and when the browser tab regains focus, with a pulsing `LIVE` indicator showing when data was last synced.
- **Search & filter:** Search tasks by title and filter by priority (`low`, `medium`, `high`).
- **Header summary:** Live open and overdue counts (e.g., `5 open tasks / 1 overdue`).
- **Protected routes & accessibility:** Unauthenticated users are redirected to `/login`. Includes labeled inputs, visible cyan keyboard focus rings, `Escape` to close modals, responsive mobile stacking, and `prefers-reduced-motion` support.

## Tech Stack

- **Frontend:** React 18, Vite, React Router v6, Axios, Tailwind CSS v3
- **Backend:** Node.js (18+), Express.js, RESTful API
- **Database:** MongoDB with Mongoose
- **Auth & Security:** JWT in HTTP-only cookies, `bcryptjs` (12 salt rounds), `helmet`, `cors`, `cookie-parser`, `express-rate-limit`

## Folder Structure

```text
taskboard/
├── backend/
│   ├── server.js
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── app.js
│       ├── config/
│       │   ├── db.js
│       │   └── env.js
│       ├── middleware/
│       │   ├── auth.js
│       │   ├── errorHandler.js
│       │   └── validate.js
│       ├── models/
│       │   ├── Task.js
│       │   └── User.js
│       └── routes/
│           ├── auth.js
│           └── tasks.js
├── frontend/
│   ├── index.html
│   ├── .env.example
│   ├── .env.development
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── components/
│       │   ├── AuthLayout.jsx
│       │   ├── Icons.jsx
│       │   ├── Navbar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── TaskCard.jsx
│       │   └── TaskForm.jsx
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── lib/
│       │   ├── api.js
│       │   └── deadline.js
│       └── pages/
│           ├── Dashboard.jsx
│           ├── Login.jsx
│           └── Register.jsx
├── .gitignore
└── README.md
```

## API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Health check returning `{ status: "ok", timestamp }` |
| `POST` | `/api/auth/register` | Public | Register a new user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/login` | Public | Authenticate user and set HTTP-only JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear the JWT auth cookie |
| `GET` | `/api/auth/me` | Protected | Return the currently authenticated user |
| `GET` | `/api/tasks` | Protected | List the user's tasks (supports `?search=`, `?priority=`, `?status=`) |
| `POST` | `/api/tasks` | Protected | Create a new task owned by the logged-in user |
| `PUT` | `/api/tasks/:id` | Protected | Update a task owned by the logged-in user |
| `PATCH` | `/api/tasks/:id/status` | Protected | Update only the task's `status` field |
| `DELETE` | `/api/tasks/:id` | Protected | Delete a task owned by the logged-in user |

All error responses use the format `{ "message": "..." }`.

## Run Locally

### Prerequisites

- Node.js 18+ and npm
- A running MongoDB instance (local MongoDB Community Server or a MongoDB Atlas connection string)

### 1. Generate a JWT Secret

Run this command in your terminal to generate a strong 64-character hex secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 2. Configure and Start the Backend

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your `MONGO_URI` and generated `JWT_SECRET`:

```env
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/taskboard
JWT_SECRET=paste_your_generated_secret_here
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

Start the API server:

```bash
npm run dev
```

The backend runs on `http://localhost:5000`. It will refuse to start with a clear error message if `JWT_SECRET` or `MONGO_URI` is missing.

### 3. Configure and Start the Frontend

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

`frontend/.env.development` is already configured with `VITE_API_URL=http://localhost:5000/api`. Open `http://localhost:5173` in your browser.

## Security Notes

- **HTTP-only JWT cookies:** Tokens are stored in `httpOnly` cookies rather than `localStorage`, preventing JavaScript access during XSS attacks. In production, cookies use `secure: true` and `sameSite: "none"`; in development, `secure: false` and `sameSite: "lax"`.
- **Password hashing:** Passwords are hashed with `bcryptjs` using 12 salt rounds and excluded from queries by default (`select: false`).
- **Generic login errors:** Failed logins return `"Invalid email or password"` whether the email does not exist or the password is wrong, reducing account enumeration risk.
- **Input validation & whitelisting:** Request payloads are explicitly whitelisted to prevent mass assignment, ObjectIds are validated before querying, and regex search input is escaped before querying MongoDB.
- **Strict ownership scoping:** Every task query filters by `user: req.user._id` so users receive `404` when trying to access or mutate another user's task.
- **Hardened headers & rate limiting:** Uses `helmet`, credentialed CORS restricted to `CLIENT_URL`, a `10kb` JSON body limit, `trust proxy` enabled, and `express-rate-limit` on `/api/auth/login` and `/api/auth/register`.

## Testing

> **Warning:** Both the API and Playwright end-to-end tests create temporary test users and tasks in whatever database `MONGO_URI` points to, then delete them during cleanup. Use a dedicated development/test database whenever possible.

### Playwright UI End-to-End Tests

Make sure the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) are running, then run:

```bash
cd e2e
npm install
npx playwright install chromium
npm run test:e2e
```

Screenshots captured by the suite are saved under `docs/screenshots/`.

### Backend API Verification

With `backend/.env` configured, start the backend (`cd backend && npm run dev`) and verify `GET http://localhost:5000/api/health` returns `{ "status": "ok", ... }`. Full authenticated CRUD, cookie auth, and cross-user isolation checks are covered through the live API and Playwright suites.

## Screenshots

### Desktop Board (1440×900)

![Taskboard Desktop Operations Board](docs/screenshots/board-desktop.png)

### Mobile Board (390×844)

![Taskboard Mobile Operations Board](docs/screenshots/board-mobile.png)

