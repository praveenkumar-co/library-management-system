"""Flask REST API entry point for Athenaeum Library Management System (Python + SQLite)."""

from __future__ import annotations

import os
import re
import sys
from datetime import date, datetime, timedelta, timezone
from functools import wraps
from pathlib import Path
from typing import Any, Callable, Optional

import jwt
from flask import Flask, g, jsonify, request

ROOT_DIR = Path(__file__).resolve().parents[1]
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from library.database import default_db_path, get_connection  # noqa: E402
from library.repository import Repository  # noqa: E402
from library.seed import ensure_seeded  # noqa: E402
from library.services import (  # noqa: E402
    DAILY_FINE_RS,
    MAX_OPEN_LOANS,
    LibraryError,
    LibraryService,
    verify_password,
)

EMAIL_REGEX = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")


def create_app(db_path: Optional[str] = None, auto_seed: bool = True) -> Flask:
    app = Flask(__name__)
    app.config["DB_PATH"] = db_path or os.environ.get("SQLITE_DB_PATH") or default_db_path()
    app.config["JWT_SECRET"] = os.environ.get("JWT_SECRET", "athenaeum_sqlite_dev_secret_2026")
    app.config["AUTO_SEED"] = auto_seed

    def get_repo() -> Repository:
        if "repo" not in g:
            conn = get_connection(app.config["DB_PATH"])
            repo = Repository(conn)
            if app.config["AUTO_SEED"]:
                ensure_seeded(repo)
            g.conn = conn
            g.repo = repo
        return g.repo

    @app.teardown_appcontext
    def close_db(_exc: Optional[BaseException] = None) -> None:
        conn = g.pop("conn", None)
        if conn is not None:
            conn.close()

    @app.after_request
    def add_cors_headers(response):
        origin = request.headers.get("Origin")
        if origin:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Credentials"] = "true"
            response.headers["Access-Control-Allow-Headers"] = "Content-Type, Authorization"
            response.headers["Access-Control-Allow-Methods"] = "GET, POST, PUT, DELETE, OPTIONS"
        return response

    @app.before_request
    def handle_preflight():
        if request.method == "OPTIONS":
            return ("", 204)
        return None

    def sign_token(user_id: int, role: str) -> str:
        payload = {
            "id": user_id,
            "role": role,
            "exp": datetime.now(timezone.utc) + timedelta(days=7),
        }
        return jwt.encode(payload, app.config["JWT_SECRET"], algorithm="HS256")

    def serialize_student(row) -> dict[str, Any]:
        return {
            "id": row["student_id"],
            "name": row["name"],
            "email": row["email"],
            "libraryCardId": row["library_card_id"] or f"LIB-{row['student_id']}",
            "department": row["department"] or "Computer Science",
            "role": "student",
            "maxBorrowLimit": row["max_borrow_limit"] or MAX_OPEN_LOANS,
        }

    def serialize_librarian(row) -> dict[str, Any]:
        return {
            "id": row["librarian_id"],
            "name": row["name"],
            "email": row["email"] or row["username"],
            "libraryCardId": f"STAFF-{row['librarian_id']:02d}",
            "department": "Central Library",
            "role": "librarian",
            "maxBorrowLimit": MAX_OPEN_LOANS,
        }

    def serialize_book(row, active_loan=None) -> dict[str, Any]:
        return {
            "_id": str(row["book_id"]),
            "bookId": row["book_id"],
            "isbn": row["isbn"],
            "callNumber": row["call_number"],
            "title": row["title"],
            "author": row["author"],
            "publisher": row["publisher"],
            "publicationYear": row["publication_year"],
            "category": row["category"],
            "shelfLocation": row["shelf_location"],
            "synopsis": row["synopsis"],
            "totalCopies": row["total_copies"],
            "availableCopies": row["available_copies"],
            "status": row["status"],
            "issuedToMe": active_loan is not None,
            "myLoanId": str(active_loan["loan_id"]) if active_loan else None,
            "myDueDate": active_loan["due_date"] if active_loan else None,
        }

    def serialize_loan(row, include_student: bool = False) -> dict[str, Any]:
        is_returned = row["return_date"] is not None
        overdue_days = 0
        accrued_fine = row["fine"] or 0
        if not is_returned:
            due = date.fromisoformat(row["due_date"])
            today = date.today()
            overdue_days = max(0, (today - due).days)
            accrued_fine = overdue_days * DAILY_FINE_RS

        data: dict[str, Any] = {
            "_id": str(row["loan_id"]),
            "issuedAt": row["issue_date"],
            "dueDate": row["due_date"],
            "returnedAt": row["return_date"],
            "status": "returned" if is_returned else "issued",
            "fineAmount": row["fine"] or 0,
            "overdueDays": overdue_days,
            "accruedFine": accrued_fine,
            "book": {
                "_id": str(row["book_id"]),
                "title": row["title"],
                "author": row["author"],
                "isbn": row["isbn"],
                "callNumber": row["call_number"],
                "shelfLocation": row["shelf_location"] if "shelf_location" in row.keys() else "",
                "category": row["category"] if "category" in row.keys() else "",
            },
        }
        if include_student:
            data["student"] = {
                "_id": str(row["student_id"]),
                "name": row["student_name"],
                "email": row["student_email"],
                "libraryCardId": row["library_card_id"] or f"LIB-{row['student_id']}",
                "department": row["department"],
            }
        return data

    def require_auth(role: Optional[str] = None) -> Callable:
        def decorator(fn: Callable) -> Callable:
            @wraps(fn)
            def wrapper(*args, **kwargs):
                auth_header = request.headers.get("Authorization", "")
                if not auth_header.startswith("Bearer "):
                    raise LibraryError("Authentication required. Please sign in.", 401)
                token = auth_header[7:].strip()
                try:
                    decoded = jwt.decode(token, app.config["JWT_SECRET"], algorithms=["HS256"])
                except jwt.PyJWTError as exc:
                    raise LibraryError(
                        "Session expired or invalid token. Please sign in again.", 401
                    ) from exc

                repo = get_repo()
                token_role = decoded.get("role")
                token_id = decoded.get("id")
                if token_role == "librarian":
                    row = repo.get_librarian_by_id(token_id)
                    if not row:
                        raise LibraryError("Account no longer exists.", 401)
                    g.user = serialize_librarian(row)
                    g.librarian_row = row
                else:
                    row = repo.get_student(token_id)
                    if not row:
                        raise LibraryError("Account no longer exists.", 401)
                    g.user = serialize_student(row)
                    g.student_row = row

                if role and g.user["role"] != role:
                    raise LibraryError("You do not have permission to perform this action.", 403)
                return fn(*args, **kwargs)

            return wrapper

        return decorator

    @app.errorhandler(LibraryError)
    def handle_library_error(err: LibraryError):
        return jsonify({"success": False, "message": str(err)}), err.status_code

    @app.errorhandler(404)
    def handle_not_found(_err):
        return (
            jsonify(
                {"success": False, "message": f"Route not found: {request.method} {request.path}"}
            ),
            404,
        )

    @app.get("/")
    def root():
        return jsonify(
            {
                "success": True,
                "message": "Athenaeum Library API is running (Python + SQLite)",
                "health": "/api/health",
            }
        )

    @app.get("/api/health")
    def health():
        get_repo()
        return jsonify(
            {
                "success": True,
                "status": "ok",
                "service": "library-management-system",
                "database": "sqlite",
            }
        )

    # --- Auth Routes ---
    @app.post("/api/auth/register")
    def register():
        body = request.get_json(silent=True) or {}
        name = str(body.get("name", "")).strip()
        email = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))
        department = str(body.get("department", "Computer Science")).strip() or "Computer Science"

        if len(name) < 2:
            raise LibraryError("Full name must be at least 2 characters.")
        if not EMAIL_REGEX.match(email):
            raise LibraryError("Please provide a valid email address.")
        if len(password) < 6:
            raise LibraryError("Password must be at least 6 characters.")

        repo = get_repo()
        if repo.get_student_by_email(email) or repo.get_librarian_by_email(email):
            raise LibraryError("An account with this email already exists.", 409)

        svc = LibraryService(repo)
        svc.current_librarian = repo.get_first_librarian()
        student_id = svc.add_student(
            student_id=None,
            name=name,
            email=email,
            password=password,
            library_card_id="",
            department=department,
        )
        repo.conn.execute(
            "UPDATE students SET library_card_id = ? WHERE student_id = ?",
            (f"LIB-{2000 + student_id}", student_id),
        )
        repo.conn.commit()
        student = repo.get_student(student_id)
        return (
            jsonify(
                {
                    "success": True,
                    "token": sign_token(student_id, "student"),
                    "user": serialize_student(student),
                }
            ),
            201,
        )

    @app.post("/api/auth/login")
    def login():
        body = request.get_json(silent=True) or {}
        identifier = str(body.get("email", "")).strip().lower()
        password = str(body.get("password", ""))

        if not identifier or not password:
            raise LibraryError("Email and password are required.")

        repo = get_repo()
        librarian = repo.get_librarian_by_email(identifier) or repo.get_librarian_by_username(
            identifier
        )
        if librarian and verify_password(password, librarian["password_hash"]):
            return jsonify(
                {
                    "success": True,
                    "token": sign_token(librarian["librarian_id"], "librarian"),
                    "user": serialize_librarian(librarian),
                }
            )

        student = repo.get_student_by_email(identifier)
        if student and verify_password(password, student["password_hash"]):
            return jsonify(
                {
                    "success": True,
                    "token": sign_token(student["student_id"], "student"),
                    "user": serialize_student(student),
                }
            )

        raise LibraryError("Invalid email or password.", 401)

    @app.get("/api/auth/me")
    @require_auth()
    def get_me():
        return jsonify({"success": True, "user": g.user})

    # --- Book Routes ---
    @app.get("/api/books")
    @require_auth()
    def list_books():
        repo = get_repo()
        search = request.args.get("search", "")
        category = request.args.get("category")
        available_only = request.args.get("availableOnly") == "true"

        books = repo.search_books(search, category=category, available_only=available_only)
        categories = repo.list_categories()
        stats = repo.catalog_stats()

        active_by_book = {}
        my_active_count = 0
        if g.user["role"] == "student":
            open_loans = repo.list_open_loans_for_student(g.user["id"])
            active_by_book = {l["book_id"]: l for l in open_loans}
            my_active_count = len(open_loans)

        stats["myActiveLoans"] = my_active_count
        return jsonify(
            {
                "success": True,
                "books": [serialize_book(b, active_by_book.get(b["book_id"])) for b in books],
                "categories": categories,
                "stats": stats,
            }
        )

    @app.get("/api/books/<int:book_id>")
    @require_auth()
    def get_book(book_id: int):
        repo = get_repo()
        book = repo.get_book(book_id)
        if not book:
            raise LibraryError("Book not found in catalog.", 404)
        active_loan = (
            repo.get_open_loan_for_student_book(g.user["id"], book_id)
            if g.user["role"] == "student"
            else None
        )
        return jsonify({"success": True, "book": serialize_book(book, active_loan)})

    @app.post("/api/books")
    @require_auth(role="librarian")
    def create_book():
        body = request.get_json(silent=True) or {}
        isbn = str(body.get("isbn", "")).strip()
        title = str(body.get("title", "")).strip()
        author = str(body.get("author", "")).strip()
        category = str(body.get("category", "")).strip()
        try:
            total_copies = int(body.get("totalCopies", 1))
        except (TypeError, ValueError) as exc:
            raise LibraryError("Total copies must be an integer between 1 and 500.") from exc

        if len(isbn) < 5:
            raise LibraryError("A valid ISBN is required.")
        if len(title) < 2 or len(author) < 2 or len(category) < 2:
            raise LibraryError("Title, author, and category are required.")
        if total_copies < 1 or total_copies > 500:
            raise LibraryError("Total copies must be between 1 and 500.")

        repo = get_repo()
        svc = LibraryService(repo)
        svc.current_librarian = g.librarian_row
        book_id = svc.add_book(
            book_id=None,
            title=title,
            author=author,
            isbn=isbn,
            call_number=str(body.get("callNumber", "GEN-100")).strip() or "GEN-100",
            publisher=str(body.get("publisher", "Academic Press")).strip() or "Academic Press",
            publication_year=int(body.get("publicationYear") or date.today().year),
            category=category,
            shelf_location=str(body.get("shelfLocation", "Floor 1 · Main Stack")).strip()
            or "Floor 1 · Main Stack",
            synopsis=str(body.get("synopsis", "")).strip(),
            total_copies=total_copies,
        )
        return jsonify({"success": True, "book": serialize_book(repo.get_book(book_id))}), 201

    @app.put("/api/books/<int:book_id>")
    @require_auth(role="librarian")
    def update_book(book_id: int):
        repo = get_repo()
        book = repo.get_book(book_id)
        if not book:
            raise LibraryError("Book not found in catalog.", 404)

        body = request.get_json(silent=True) or {}
        updates: dict[str, Any] = {}

        if "totalCopies" in body:
            try:
                new_total = int(body["totalCopies"])
            except (TypeError, ValueError) as exc:
                raise LibraryError("Total copies must be an integer.") from exc
            issued_count = book["total_copies"] - book["available_copies"]
            if new_total < 1:
                raise LibraryError("Total copies must be at least 1.")
            if new_total < issued_count:
                raise LibraryError(
                    f"Total copies cannot be less than currently issued copies ({issued_count})."
                )
            new_avail = new_total - issued_count
            updates["total_copies"] = new_total
            updates["available_copies"] = new_avail
            updates["status"] = "Available" if new_avail > 0 else "Issued"

        mapping = {
            "isbn": "isbn",
            "callNumber": "call_number",
            "title": "title",
            "author": "author",
            "publisher": "publisher",
            "publicationYear": "publication_year",
            "category": "category",
            "shelfLocation": "shelf_location",
            "synopsis": "synopsis",
        }
        for camel, col in mapping.items():
            if camel in body:
                updates[col] = body[camel]

        repo.update_book(book_id, updates)
        return jsonify({"success": True, "book": serialize_book(repo.get_book(book_id))})

    @app.delete("/api/books/<int:book_id>")
    @require_auth(role="librarian")
    def delete_book(book_id: int):
        repo = get_repo()
        svc = LibraryService(repo)
        svc.current_librarian = g.librarian_row
        svc.delete_book(book_id)
        return jsonify({"success": True, "message": "Book removed from catalog."})

    # --- Loan Routes ---
    @app.post("/api/loans/issue")
    @require_auth()
    def issue_book():
        if g.user["role"] != "student":
            raise LibraryError("Please sign in with a student card to issue a book.", 403)
        body = request.get_json(silent=True) or {}
        raw_book_id = body.get("bookId")
        if raw_book_id is None:
            raise LibraryError("Book identifier is required.")

        repo = get_repo()
        svc = LibraryService(repo)
        svc.current_librarian = repo.get_first_librarian()
        loan_id, _due = svc.issue_book(int(raw_book_id), g.user["id"], today=date.today())

        loans = repo.list_loans_for_student(g.user["id"])
        created = next(l for l in loans if l["loan_id"] == loan_id)
        book = repo.get_book(int(raw_book_id))
        return (
            jsonify(
                {
                    "success": True,
                    "loan": serialize_loan(created),
                    "availableCopies": book["available_copies"],
                }
            ),
            201,
        )

    @app.post("/api/loans/<int:loan_id>/return")
    @require_auth()
    def return_book(loan_id: int):
        repo = get_repo()
        loan = repo.get_loan(loan_id)
        if not loan:
            raise LibraryError("Loan record not found.", 404)
        if g.user["role"] != "librarian" and loan["student_id"] != g.user["id"]:
            raise LibraryError("You are not authorized to return this loan.", 403)

        svc = LibraryService(repo)
        fine = svc.return_loan_by_id(loan_id, today=date.today())
        overdue_days = fine // DAILY_FINE_RS

        all_loans = repo.list_all_loans()
        updated = next(l for l in all_loans if l["loan_id"] == loan_id)
        return jsonify(
            {
                "success": True,
                "loan": serialize_loan(updated, include_student=True),
                "overdueDays": overdue_days,
                "fineAmount": fine,
            }
        )

    @app.get("/api/loans/my")
    @require_auth()
    def my_loans():
        if g.user["role"] != "student":
            return jsonify({"success": True, "loans": []})
        repo = get_repo()
        loans = repo.list_loans_for_student(g.user["id"])
        return jsonify({"success": True, "loans": [serialize_loan(l) for l in loans]})

    @app.get("/api/loans/all")
    @require_auth(role="librarian")
    def all_loans():
        repo = get_repo()
        loans = repo.list_all_loans()
        return jsonify(
            {"success": True, "loans": [serialize_loan(l, include_student=True) for l in loans]}
        )

    return app


app = create_app()

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5002))
    print(f"Athenaeum Python + SQLite API running on http://localhost:{port}")
    app.run(host="0.0.0.0", port=port, debug=True)
