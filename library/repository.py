"""Data Access Layer: encapsulates all SQLite SQL operations."""

import sqlite3
from typing import Any, Optional


class Repository:
    def __init__(self, conn: sqlite3.Connection) -> None:
        self.conn = conn

    # --- Librarians ---
    def create_librarian(
        self,
        name: str,
        username: str,
        password_hash: str,
        email: Optional[str] = None,
    ) -> int:
        cur = self.conn.execute(
            "INSERT INTO librarians (name, username, email, password_hash) VALUES (?, ?, ?, ?)",
            (name, username, email, password_hash),
        )
        self.conn.commit()
        return int(cur.lastrowid)

    def get_librarian_by_username(self, username: str) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM librarians WHERE username = ?", (username,)
        ).fetchone()

    def get_librarian_by_email(self, email: str) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM librarians WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()

    def get_librarian_by_id(self, librarian_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM librarians WHERE librarian_id = ?", (librarian_id,)
        ).fetchone()

    def get_first_librarian(self) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM librarians ORDER BY librarian_id ASC LIMIT 1"
        ).fetchone()

    # --- Students ---
    def create_student(
        self,
        student_id: Optional[int],
        name: str,
        email: str,
        password_hash: str = "",
        library_card_id: str = "",
        department: str = "Computer Science",
        max_borrow_limit: int = 3,
    ) -> int:
        if student_id is None:
            cur = self.conn.execute(
                """
                INSERT INTO students (name, email, password_hash, library_card_id, department, max_borrow_limit)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (name, email, password_hash, library_card_id, department, max_borrow_limit),
            )
            self.conn.commit()
            return int(cur.lastrowid)

        self.conn.execute(
            """
            INSERT INTO students (student_id, name, email, password_hash, library_card_id, department, max_borrow_limit)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (int(student_id), name, email, password_hash, library_card_id, department, max_borrow_limit),
        )
        self.conn.commit()
        return int(student_id)

    def get_student(self, student_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM students WHERE student_id = ?", (student_id,)
        ).fetchone()

    def get_student_by_email(self, email: str) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM students WHERE LOWER(email) = LOWER(?)", (email,)
        ).fetchone()

    # --- Books ---
    def create_book(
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
        available_copies: Optional[int] = None,
    ) -> int:
        avail = total_copies if available_copies is None else available_copies
        status = "Available" if avail > 0 else "Issued"

        if book_id is None:
            cur = self.conn.execute(
                """
                INSERT INTO books (
                  isbn, call_number, title, author, publisher, publication_year,
                  category, shelf_location, synopsis, total_copies, available_copies, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    isbn,
                    call_number,
                    title,
                    author,
                    publisher,
                    publication_year,
                    category,
                    shelf_location,
                    synopsis,
                    total_copies,
                    avail,
                    status,
                ),
            )
            self.conn.commit()
            return int(cur.lastrowid)

        self.conn.execute(
            """
            INSERT INTO books (
              book_id, isbn, call_number, title, author, publisher, publication_year,
              category, shelf_location, synopsis, total_copies, available_copies, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                int(book_id),
                isbn,
                call_number,
                title,
                author,
                publisher,
                publication_year,
                category,
                shelf_location,
                synopsis,
                total_copies,
                avail,
                status,
            ),
        )
        self.conn.commit()
        return int(book_id)

    def get_book(self, book_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM books WHERE book_id = ?", (book_id,)
        ).fetchone()

    def get_book_by_isbn(self, isbn: str) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM books WHERE isbn = ? AND isbn != ''", (isbn,)
        ).fetchone()

    def update_book(self, book_id: int, fields: dict[str, Any]) -> None:
        if not fields:
            return
        cols = ", ".join(f"{k} = ?" for k in fields)
        vals = list(fields.values()) + [book_id]
        self.conn.execute(f"UPDATE books SET {cols} WHERE book_id = ?", vals)
        self.conn.commit()

    def delete_book(self, book_id: int) -> None:
        self.conn.execute("DELETE FROM loans WHERE book_id = ?", (book_id,))
        self.conn.execute("DELETE FROM books WHERE book_id = ?", (book_id,))
        self.conn.commit()

    def search_books(
        self,
        keyword: str = "",
        category: Optional[str] = None,
        available_only: bool = False,
    ) -> list[sqlite3.Row]:
        clauses = []
        params: list[Any] = []

        if category and category != "All":
            clauses.append("category = ?")
            params.append(category)

        if available_only:
            clauses.append("available_copies > 0")

        if keyword and keyword.strip():
            kw = keyword.strip()
            like = f"%{kw}%"
            clauses.append(
                "(LOWER(title) LIKE LOWER(?) OR LOWER(author) LIKE LOWER(?) "
                "OR LOWER(isbn) LIKE LOWER(?) OR LOWER(call_number) LIKE LOWER(?) "
                "OR LOWER(category) LIKE LOWER(?) OR CAST(book_id AS TEXT) = ?)"
            )
            params.extend([like, like, like, like, like, kw])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        return self.conn.execute(
            f"SELECT * FROM books {where_sql} ORDER BY title ASC, book_id ASC",
            params,
        ).fetchall()

    def list_categories(self) -> list[str]:
        rows = self.conn.execute(
            "SELECT DISTINCT category FROM books WHERE category != '' ORDER BY category ASC"
        ).fetchall()
        return [r["category"] for r in rows]

    def catalog_stats(self) -> dict[str, int]:
        row = self.conn.execute(
            """
            SELECT
              COUNT(*) AS total_titles,
              COALESCE(SUM(total_copies), 0) AS total_copies,
              COALESCE(SUM(available_copies), 0) AS available_copies
            FROM books
            """
        ).fetchone()
        return {
            "totalTitles": int(row["total_titles"]),
            "totalCopies": int(row["total_copies"]),
            "availableCopies": int(row["available_copies"]),
        }

    # --- Loans ---
    def count_open_loans(self, student_id: int) -> int:
        row = self.conn.execute(
            "SELECT COUNT(*) AS cnt FROM loans WHERE student_id = ? AND return_date IS NULL",
            (student_id,),
        ).fetchone()
        return int(row["cnt"])

    def count_open_loans_for_book(self, book_id: int) -> int:
        row = self.conn.execute(
            "SELECT COUNT(*) AS cnt FROM loans WHERE book_id = ? AND return_date IS NULL",
            (book_id,),
        ).fetchone()
        return int(row["cnt"])

    def get_open_loan_by_book(self, book_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM loans WHERE book_id = ? AND return_date IS NULL ORDER BY loan_id ASC LIMIT 1",
            (book_id,),
        ).fetchone()

    def get_open_loan_for_student_book(
        self, student_id: int, book_id: int
    ) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM loans WHERE student_id = ? AND book_id = ? AND return_date IS NULL",
            (student_id, book_id),
        ).fetchone()

    def get_loan(self, loan_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM loans WHERE loan_id = ?", (loan_id,)
        ).fetchone()

    def list_open_loans_for_student(self, student_id: int) -> list[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM loans WHERE student_id = ? AND return_date IS NULL",
            (student_id,),
        ).fetchall()

    def list_loans_for_student(self, student_id: int) -> list[sqlite3.Row]:
        return self.conn.execute(
            """
            SELECT l.*, b.title, b.author, b.isbn, b.call_number, b.shelf_location, b.category
            FROM loans l
            JOIN books b ON b.book_id = l.book_id
            WHERE l.student_id = ?
            ORDER BY (l.return_date IS NOT NULL) ASC, l.issue_date DESC, l.loan_id DESC
            """,
            (student_id,),
        ).fetchall()

    def list_all_loans(self) -> list[sqlite3.Row]:
        return self.conn.execute(
            """
            SELECT l.*, b.title, b.author, b.isbn, b.call_number,
                   s.name AS student_name, s.email AS student_email,
                   s.library_card_id, s.department
            FROM loans l
            JOIN books b ON b.book_id = l.book_id
            JOIN students s ON s.student_id = l.student_id
            ORDER BY (l.return_date IS NOT NULL) ASC, l.issue_date DESC, l.loan_id DESC
            """
        ).fetchall()

    def create_loan_and_issue_book(
        self,
        book_id: int,
        student_id: int,
        librarian_id: int,
        issue_date: str,
        due_date: str,
    ) -> int:
        cur = self.conn.execute(
            """
            UPDATE books
            SET available_copies = available_copies - 1,
                status = CASE WHEN available_copies - 1 <= 0 THEN 'Issued' ELSE 'Available' END
            WHERE book_id = ? AND available_copies > 0
            """,
            (book_id,),
        )
        if cur.rowcount == 0:
            raise sqlite3.IntegrityError("No copies available")

        loan_cur = self.conn.execute(
            """
            INSERT INTO loans (book_id, student_id, librarian_id, issue_date, due_date)
            VALUES (?, ?, ?, ?, ?)
            """,
            (book_id, student_id, librarian_id, issue_date, due_date),
        )
        self.conn.commit()
        return int(loan_cur.lastrowid)

    def close_loan_and_release_book(
        self, loan_id: int, book_id: int, return_date: str, fine: int
    ) -> None:
        self.conn.execute(
            "UPDATE loans SET return_date = ?, fine = ? WHERE loan_id = ?",
            (return_date, fine, loan_id),
        )
        self.conn.execute(
            """
            UPDATE books
            SET available_copies = available_copies + 1,
                status = 'Available'
            WHERE book_id = ?
            """,
            (book_id,),
        )
        self.conn.commit()

    def list_overdue_loans(self, as_of_date: str) -> list[sqlite3.Row]:
        return self.conn.execute(
            """
            SELECT l.*, b.title, s.name AS student_name
            FROM loans l
            JOIN books b ON b.book_id = l.book_id
            JOIN students s ON s.student_id = l.student_id
            WHERE l.return_date IS NULL AND l.due_date < ?
            ORDER BY l.due_date ASC
            """,
            (as_of_date,),
        ).fetchall()

    def summary_counts(self) -> dict[str, int]:
        books = self.conn.execute("SELECT COUNT(*) AS c FROM books").fetchone()["c"]
        available = self.conn.execute(
            "SELECT COUNT(*) AS c FROM books WHERE status = 'Available'"
        ).fetchone()["c"]
        issued = self.conn.execute(
            "SELECT COUNT(*) AS c FROM books WHERE status = 'Issued'"
        ).fetchone()["c"]
        students = self.conn.execute("SELECT COUNT(*) AS c FROM students").fetchone()["c"]
        fines = self.conn.execute(
            "SELECT COALESCE(SUM(fine), 0) AS s FROM loans"
        ).fetchone()["s"]
        return {
            "books": int(books),
            "available": int(available),
            "issued": int(issued),
            "students": int(students),
            "fines": int(fines),
        }
