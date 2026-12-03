# Athenaeum — Library Management System (Web + Python Lab)

A complete **Library Management System** combining:
1. **Production Web Application (MERN Stack — Vercel Ready):** React 18 + Vite + Tailwind CSS v4 archival editorial UI backed by Express.js and MongoDB Atlas, supporting multiple book copies, ISBNs, shelf locations, student self-registration, and a Librarian Console.
2. **Academic Lab Core (`python-lab/` — Python 3.12 + SQLite + pytest):** The strict 4-layer console implementation (`Presentation → Business Logic → Data Access → SQLite 3NF Schema`) aligned with the Software Engineering Lab specification (`JCSAIMLL-001`).

---

## Business Rules (Aligned Across Both Stacks)
- **BR1 — Loan Period:** Books are issued for **14 calendar days**.
- **BR2 — Borrow Limit:** A student may hold at most **3 active books** at a time.
- **BR3 — Overdue Fine:** **₹2 per day** is charged for returns after the due date.
- **BR4 — Availability Guard:** Issued books cannot be issued again (until returned) or deleted.

---

## Folder Structure
```text
library-management-system/
├── .github/workflows/ci.yml   # GitHub Actions CI (MERN tests+build & Python pytest)
├── api/index.js               # Vercel serverless adapter
├── docs/                      # Software Engineering Design & Class Diagram
├── client/                    # React + Vite + Tailwind CSS v4 archival web UI
│   └── src/
│       ├── api/               # Axios client with JWT interceptor
│       ├── components/        # Navbar, ProtectedRoute, BookDrawer
│       ├── context/           # AuthContext
│       └── pages/             # Login, Register, Catalog, Loans, Librarian
├── server/                    # Express + Mongoose MVC backend (Vercel API)
│   ├── config/                # Env & serverless-cached MongoDB Atlas connection
│   ├── controllers/           # Thin HTTP handlers
│   ├── middlewares/           # JWT verification, role guard, error handler
│   ├── models/                # User, Book, Loan schemas
│   ├── routes/                # Express routers
│   ├── services/              # circulationService & catalogService
│   ├── tests/                 # Node unit & HTTP integration tests
│   └── seed/seedData.js       # 10 library titles, demo accounts & sample loans
├── python-lab/                # Python 3.12 + SQLite + pytest console module
│   ├── main.py                # Console presentation runner
│   ├── requirements.txt       # pytest dependency
│   ├── library/
│   │   ├── schema.sql         # 3NF SQLite relational schema
│   │   ├── database.py        # SQLite connection & schema initializer
│   │   ├── repository.py      # Pure SQL Data Access Layer
│   │   └── services.py        # LibraryService + salted PBKDF2 password hashing
│   └── tests/                 # 18 unit & SQLite integration tests (pytest)
└── vercel.json                # Full-stack Vercel routing & build config
```

---

## Documentation
- **[Software Engineering Design](./docs/SOFTWARE_ENGINEERING_DESIGN.md)** — Modularity, abstraction, cohesion & coupling analysis, major classes & attributes, class diagram, and UI design rationale.

---

## Running Locally

### A. Full-Stack Web App (MERN)
1. **Install dependencies:** `npm run install:all`
2. **Configure environment:** Copy `server/.env.example` to `server/.env` and set `MONGO_URI` and `JWT_SECRET`.
3. **Seed Atlas database:** `npm run seed`
   - Student: `student@library.edu` / `Password@123`
   - Librarian: `librarian@library.edu` / `Password@123`
4. **Run tests & build:** `npm test && npm run build`
5. **Start locally:** `npm run dev` (Backend `:5002`, Frontend `:5173`)

### B. Python + SQLite Console & PyTest Suite (`python-lab/`)
```bash
cd python-lab
python3 -m pip install -r requirements.txt
python3 main.py
python3 -m pytest -v
```

---

## Deploying to Vercel
1. Import repository on Vercel with **Root Directory** `./` and **Application Preset** `Other`.
2. Add `MONGO_URI` and `JWT_SECRET` under **Environment Variables**.
3. Deploy — `vercel.json` builds `client/dist` and routes `/api/*` to `api/index.js` while keeping `python-lab/` available in the repository for local CLI execution and GitHub Actions CI.
