"""Data Access Layer: encapsulates all SQL operations for SQLite."""

import sqlite3
from typing import Optional


class Repository:
    def __init__(self, conn: sqlite3.Connection) -> None:
        self.conn = conn

    # --- Librarians ---
    def create_librarian(self, name: str, username: str, password_hash: str) -> int:
        cur = self.conn.execute(
            "INSERT INTO librarians (name, username, password_hash) VALUES (?, ?, ?)",
            (name, username, password_hash),
        )
        self.conn.commit()
        return cur.lastrowid

    def get_librarian_by_username(self, username: str) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM librarians WHERE username = ?", (username,)
        ).fetchone()

    # --- Students ---
    def create_student(self, student_id: int, name: str, email: str) -> None:
        self.conn.execute(
            "INSERT INTO students (student_id, name, email) VALUES (?, ?, ?)",
            (student_id, name, email),
        )
        self.conn.commit()

    def get_student(self, student_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM students WHERE student_id = ?", (student_id,)
        ).fetchone()

    # --- Books ---
    def create_book(self, book_id: int, title: str, author: str) -> None:
        self.conn.execute(
            "INSERT INTO books (book_id, title, author, status) VALUES (?, ?, ?, 'Available')",
            (book_id, title, author),
        )
        self.conn.commit()

    def get_book(self, book_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM books WHERE book_id = ?", (book_id,)
        ).fetchone()

    def update_book_details(self, book_id: int, title: str, author: str) -> None:
        self.conn.execute(
            "UPDATE books SET title = ?, author = ? WHERE book_id = ?",
            (title, author, book_id),
        )
        self.conn.commit()

    def delete_book(self, book_id: int) -> None:
        self.conn.execute("DELETE FROM loans WHERE book_id = ?", (book_id,))
        self.conn.execute("DELETE FROM books WHERE book_id = ?", (book_id,))
        self.conn.commit()

    def search_books(self, keyword: str) -> list[sqlite3.Row]:
        like = f"%{keyword.strip()}%"
        return self.conn.execute(
            """
            SELECT * FROM books
            WHERE LOWER(title) LIKE LOWER(?)
               OR LOWER(author) LIKE LOWER(?)
               OR CAST(book_id AS TEXT) = ?
            ORDER BY book_id ASC
            """,
            (like, like, keyword.strip()),
        ).fetchall()

    # --- Loans ---
    def count_open_loans(self, student_id: int) -> int:
        row = self.conn.execute(
            "SELECT COUNT(*) AS cnt FROM loans WHERE student_id = ? AND return_date IS NULL",
            (student_id,),
        ).fetchone()
        return int(row["cnt"])

    def get_open_loan_by_book(self, book_id: int) -> Optional[sqlite3.Row]:
        return self.conn.execute(
            "SELECT * FROM loans WHERE book_id = ? AND return_date IS NULL",
            (book_id,),
        ).fetchone()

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
            INSERT INTO loans (book_id, student_id, librarian_id, issue_date, due_date)
            VALUES (?, ?, ?, ?, ?)
            """,
            (book_id, student_id, librarian_id, issue_date, due_date),
        )
        self.conn.execute(
            "UPDATE books SET status = 'Issued' WHERE book_id = ?",
            (book_id,),
        )
        self.conn.commit()
        return cur.lastrowid

    def close_loan_and_release_book(
        self, loan_id: int, book_id: int, return_date: str, fine: int
    ) -> None:
        self.conn.execute(
            "UPDATE loans SET return_date = ?, fine = ? WHERE loan_id = ?",
            (return_date, fine, loan_id),
        )
        self.conn.execute(
            "UPDATE books SET status = 'Available' WHERE book_id = ?",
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
