# Athenaeum — MERN Library Management System

A modular, production-structured **MERN Stack (MongoDB, Express, React, Node.js)** Library Management System featuring an archival editorial UI, automated circulation & fine calculation, automated tests, CI pipeline, and single-project **Vercel** deployment.

## Documentation
- **[Software Engineering Design](./docs/SOFTWARE_ENGINEERING_DESIGN.md)** — Modularity, abstraction, cohesion & coupling analysis, class definitions, class diagram, and UI design rationale.

## Core Capabilities
- **Search & Discovery:** Filter the catalog by title, author, ISBN, call number, subject category, and live shelf availability, with a slide-over archival dossier drawer.
- **Atomic Issue & Return Workflows:** Enforces 14-day loan periods, 5-book borrowing limits, duplicate-loan prevention, atomic inventory decrements on issue, and automatic ₹10/day overdue fine calculation on return.
- **Role-Based Access:** Separate Student Circulation Desk and Librarian Inventory/Circulation Console protected by JWT authentication and `bcryptjs` hashing.

## Folder Structure
```text
library-management-system/
├── .github/workflows/ci.yml   # GitHub Actions CI (tests + Vite build)
├── api/index.js               # Vercel serverless adapter
├── docs/                      # Software Engineering Design & Class Diagram
├── client/                    # React + Vite + Tailwind CSS v4 frontend
│   └── src/
│       ├── api/               # Axios client with JWT interceptor
│       ├── components/        # Navbar, ProtectedRoute, BookDrawer
│       ├── context/           # AuthContext
│       └── pages/             # Login, Register, Catalog, Loans, Librarian
├── server/                    # Express + Mongoose MVC backend
│   ├── config/                # Env & serverless-cached MongoDB connection
│   ├── controllers/           # Thin HTTP request/response handlers
│   ├── middlewares/           # JWT verification, role guard, error handler
│   ├── models/                # User, Book, Loan schemas
│   ├── routes/                # Express routers
│   ├── services/              # High-cohesion circulationService & catalogService
│   ├── utils/                 # ApiError, asyncHandler, validators
│   ├── tests/                 # Unit & HTTP integration tests (node:test)
│   └── seed/seedData.js       # 10 library titles, 2 accounts & sample loans
└── vercel.json                # Full-stack Vercel routing & build config
```

## Local Setup
1. **Install dependencies:** `npm run install:all`
2. **Configure environment:** Copy `server/.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET`.
3. **Seed database:** `npm run seed`
   - Student: `student@library.edu` / `Password@123`
   - Librarian: `librarian@library.edu` / `Password@123`
4. **Run tests & build:** `npm test && npm run build`
5. **Start locally:** `npm run dev` (Backend `:5002`, Frontend `:5173`)

## Deploying to Vercel
1. Import repository on Vercel with **Root Directory** `./` and **Application Preset** `Other`.
2. Add `MONGO_URI` and `JWT_SECRET` under **Environment Variables**.
3. Deploy — `vercel.json` builds `client/dist` and routes `/api/*` to `api/index.js`.
