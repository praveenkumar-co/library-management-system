"""Business Logic Layer: enforces validation, security, and lending rules (BR1-BR4)."""

import hashlib
import hmac
import os
import sqlite3
from datetime import date, timedelta
from typing import Optional

from .repository import Repository

LOAN_DAYS = 14        # BR1
MAX_OPEN_LOANS = 3    # BR2
DAILY_FINE_RS = 2     # BR3


class LibraryError(Exception):
    """Domain validation or business rule error."""

    def __init__(self, message: str, status_code: int = 400) -> None:
        super().__init__(message)
        self.status_code = status_code


def hash_password(password: str) -> str:
    salt = os.urandom(16).hex()
    digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt), 100_000
    ).hex()
    return f"{salt}${digest}"


def verify_password(password: str, stored: str) -> bool:
    if not stored or "$" not in stored:
        return False
    salt, expected_digest = stored.split("$", 1)
    candidate_digest = hashlib.pbkdf2_hmac(
        "sha256", password.encode("utf-8"), bytes.fromhex(salt), 100_000
    ).hex()
    return hmac.compare_digest(candidate_digest, expected_digest)


class LibraryService:
    def __init__(self, repo: Repository) -> None:
        self.repo = repo
        self.current_librarian: Optional[sqlite3.Row] = None

    def _require_login(self) -> sqlite3.Row:
        if self.current_librarian is None:
            raise LibraryError("Access denied: librarian login required.", 401)
        return self.current_librarian

    @staticmethod
    def calculate_fine(due_date: date, return_date: date) -> int:
        late_days = (return_date - due_date).days
        return max(0, late_days) * DAILY_FINE_RS

    # --- Librarian Authentication ---
    def register_librarian(
        self,
        name: str,
        username: str,
        password: str,
        email: Optional[str] = None,
    ) -> int:
        if not name.strip() or not username.strip():
            raise LibraryError("Name and username are required.")
        if len(password) < 6:
            raise LibraryError("Password must be at least 6 characters.")
        try:
            return self.repo.create_librarian(
                name.strip(),
                username.strip(),
                hash_password(password),
                email.strip().lower() if email else None,
            )
        except sqlite3.IntegrityError as exc:
            raise LibraryError(f"Username '{username}' already exists.", 409) from exc

    def login(self, username: str, password: str) -> sqlite3.Row:
        librarian = self.repo.get_librarian_by_username(username.strip())
        if librarian is None or not verify_password(password, librarian["password_hash"]):
            raise LibraryError("Invalid username or password.", 401)
        self.current_librarian = librarian
        return librarian

    # --- Book & Student Management ---
    def add_book(
        self,
        book_id: Optional[int],
        title: str,
        author: str,
        isbn: str = "",
        call_number: str = "GEN-101",
        publisher: str = "Academic Press",
        publication_year: int = 2024,
        category: str = "Computer Science",
        shelf_location: str = "Floor 1 · Main Stack",
        synopsis: str = "",
        total_copies: int = 1,
    ) -> int:
        self._require_login()
        if not title or not title.strip() or not author or not author.strip():
            raise LibraryError("Book title and author are required.")
        if int(total_copies) < 1:
            raise LibraryError("Total copies must be at least 1.")
        if isbn and self.repo.get_book_by_isbn(isbn.strip()):
            raise LibraryError("A volume with this ISBN already exists.", 409)
        try:
            return self.repo.create_book(
                book_id=book_id,
                title=title.strip(),
                author=author.strip(),
                isbn=isbn.strip(),
                call_number=call_number.strip() or "GEN-101",
                publisher=publisher.strip() or "Academic Press",
                publication_year=int(publication_year),
                category=category.strip() or "Computer Science",
                shelf_location=shelf_location.strip() or "Floor 1 · Main Stack",
                synopsis=synopsis.strip(),
                total_copies=int(total_copies),
            )
        except sqlite3.IntegrityError as exc:
            raise LibraryError(f"Book ID {book_id} already exists.", 409) from exc

    def delete_book(self, book_id: int) -> None:
        self._require_login()
        book = self.repo.get_book(book_id)
        if book is None:
            raise LibraryError(f"Book ID {book_id} not found.", 404)
        if book["status"] != "Available" or self.repo.count_open_loans_for_book(book_id) > 0:  # BR4
            raise LibraryError("Cannot delete a book that is currently issued.", 409)
        self.repo.delete_book(book_id)

    def add_student(
        self,
        student_id: Optional[int],
        name: str,
        email: str,
        password: str = "",
        library_card_id: str = "",
        department: str = "Computer Science",
    ) -> int:
        self._require_login()
        if not name or not name.strip():
            raise LibraryError("Student name is required.")
        if "@" not in email or "." not in email.split("@")[-1]:
            raise LibraryError("Please provide a valid email address.")
        pw_hash = hash_password(password) if password else ""
        try:
            return self.repo.create_student(
                student_id=student_id,
                name=name.strip(),
                email=email.strip().lower(),
                password_hash=pw_hash,
                library_card_id=library_card_id.strip(),
                department=department.strip() or "Computer Science",
                max_borrow_limit=MAX_OPEN_LOANS,
            )
        except sqlite3.IntegrityError as exc:
            raise LibraryError("Student ID or email already exists.", 409) from exc

    def search_books(
        self,
        keyword: str = "",
        category: Optional[str] = None,
        available_only: bool = False,
    ) -> list[sqlite3.Row]:
        return self.repo.search_books(keyword, category=category, available_only=available_only)

    # --- Circulation (Issue & Return) ---
    def issue_book(
        self, book_id: int, student_id: int, today: Optional[date] = None
    ) -> tuple[int, date]:
        librarian = self._require_login()
        today = today or date.today()

        book = self.repo.get_book(book_id)
        if book is None:
            raise LibraryError(f"Book ID {book_id} not found.", 404)

        student = self.repo.get_student(student_id)
        if student is None:
            raise LibraryError(f"Student ID {student_id} not found.", 404)

        if book["available_copies"] <= 0 or book["status"] != "Available":  # BR4
            raise LibraryError("Book is currently issued and not available.", 409)

        if self.repo.get_open_loan_for_student_book(student_id, book_id):
            raise LibraryError("You already have an active copy of this book.", 409)

        limit = student["max_borrow_limit"] or MAX_OPEN_LOANS
        if self.repo.count_open_loans(student_id) >= limit:  # BR2
            raise LibraryError(f"Student borrow limit reached ({limit} books maximum).", 400)

        due_date = today + timedelta(days=LOAN_DAYS)  # BR1
        loan_id = self.repo.create_loan_and_issue_book(
            book_id=book_id,
            student_id=student_id,
            librarian_id=librarian["librarian_id"],
            issue_date=today.isoformat(),
            due_date=due_date.isoformat(),
        )
        return loan_id, due_date

    def return_book(self, book_id: int, today: Optional[date] = None) -> int:
        self._require_login()
        today = today or date.today()

        loan = self.repo.get_open_loan_by_book(book_id)
        if loan is None:
            raise LibraryError(f"No open loan found for book ID {book_id}.", 404)

        return self.return_loan_by_id(loan["loan_id"], today=today)

    def return_loan_by_id(self, loan_id: int, today: Optional[date] = None) -> int:
        today = today or date.today()
        loan = self.repo.get_loan(loan_id)
        if loan is None:
            raise LibraryError("Loan record not found.", 404)
        if loan["return_date"] is not None:
            raise LibraryError("This book has already been returned.", 409)

        due_date = date.fromisoformat(loan["due_date"])
        fine = self.calculate_fine(due_date, today)
        self.repo.close_loan_and_release_book(
            loan_id=loan["loan_id"],
            book_id=loan["book_id"],
            return_date=today.isoformat(),
            fine=fine,
        )
        return fine

    def overdue_books(self, as_of_date: Optional[date] = None) -> list[sqlite3.Row]:
        as_of_date = as_of_date or date.today()
        return self.repo.list_overdue_loans(as_of_date.isoformat())

    def summary_report(self) -> dict[str, int]:
        return self.repo.summary_counts()
