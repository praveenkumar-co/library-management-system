# Athenaeum — Library Management System (Python + SQLite + React)

A layered **Library Management System** built with **Python 3.12**, **SQLite 3**, **Flask**, **pytest**, and a **React + Tailwind CSS** archival web interface — aligned with the Software Engineering Lab (`JCSAIMLL-001`) specification and deployable directly on **Vercel** with zero external database setup.

## Business Rules
- **BR1 — Loan Period:** Books are issued for **14 days**.
- **BR2 — Borrow Limit:** A student may hold at most **3 active books** at a time.
- **BR3 — Overdue Fine:** **₹2 per day** is charged for books returned after the due date.
- **BR4 — Availability Guard:** Books with zero available copies cannot be issued again or deleted.

## Architecture & Folder Structure
```text
library-management-system/
├── api/
│   └── index.py               # Flask REST API (Vercel Python serverless entry point)
├── client/                    # React + Vite + Tailwind CSS v4 archival Web UI
│   └── src/
│       ├── api/               # Axios HTTP client with JWT interceptor
│       ├── components/        # Navbar, ProtectedRoute, BookDrawer
│       ├── context/           # AuthContext
│       └── pages/             # Login, Register, Catalog, Loans, Librarian Console
├── library/                   # 4-Layer Python + SQLite Core
│   ├── __init__.py
│   ├── schema.sql             # 3NF SQLite tables (librarians, students, books, loans)
│   ├── database.py            # SQLite connection & foreign-key initialization
│   ├── repository.py          # Data Access Layer (pure SQL queries)
│   ├── services.py            # Business Logic Layer (BR1-BR4, PBKDF2-SHA256 hashing)
│   └── seed.py                # Auto-seeds 10 CS titles, 2 accounts & 2 sample loans
├── tests/
│   ├── conftest.py            # PyTest in-memory SQLite fixture
│   ├── test_unit.py           # 9 Unit tests (password hashing, fines, validation)
│   ├── test_integration.py    # 9 SQLite integration tests (search, issue, return, limits)
│   └── test_api.py            # Flask HTTP API integration tests
├── docs/
│   └── SOFTWARE_ENGINEERING_DESIGN.md
├── .github/workflows/ci.yml   # GitHub Actions CI (Python 3.12 pytest + React build)
├── main.py                    # Console demonstration script (Experiment 6)
├── requirements.txt           # Flask, PyJWT, pytest
└── vercel.json                # Full-stack Vercel routing (React static + Python /api)
```

## Documentation
- **[Software Engineering Design](./docs/SOFTWARE_ENGINEERING_DESIGN.md)** — Modularity, abstraction, cohesion & coupling analysis, class attributes, class diagram, and UI design rationale.

## Running Locally
1. **Install Python dependencies:**
   ```bash
   python3 -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   ```
2. **Run console demo & automated tests:**
   ```bash
   python main.py
   python -m pytest -v
   ```
3. **Run full-stack Web App locally:**
   ```bash
   npm run install:client
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Python + SQLite API: `http://localhost:5002`
   - Demo Student: `student@library.edu` / `Password@123`
   - Demo Librarian: `librarian@library.edu` / `Password@123`

## Deploying on Vercel
1. Import **`praveenkumar-co/library-management-system`** in Vercel (keep **Root Directory** `./`).
2. Set **Application Preset** to **`Other`**.
3. Optional: add `JWT_SECRET` in Environment Variables (no `MONGO_URI` needed — SQLite initializes automatically on `/tmp/library.db`).
4. Click **Deploy**.
