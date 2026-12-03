"""Presentation Layer: console demonstration of the Library Management System."""

from datetime import date

from library.database import get_connection
from library.repository import Repository
from library.services import LibraryError, LibraryService


def run_demo() -> None:
    svc = LibraryService(Repository(get_connection(":memory:")))

    # 1. Access control check before login
    try:
        svc.add_book(101, "Software Engineering", "Pressman")
    except LibraryError as err:
        print(f"[ERR] {err}")

    # 2. Register and log in librarian
    svc.register_librarian("Mrs. Sharma", "sharma", "secret123")
    try:
        svc.login("sharma", "wrong")
    except LibraryError as err:
        print(f"[ERR] {err}")

    librarian = svc.login("sharma", "secret123")
    print(f"[OK] Logged in as {librarian['name']}")

    # 3. Add books and students
    books = [
        (101, "Clean Code", "Robert C. Martin"),
        (102, "Software Engineering", "Roger S. Pressman"),
        (103, "Operating System Concepts", "Abraham Silberschatz"),
        (104, "Database System Concepts", "Henry Korth"),
        (105, "Introduction to Algorithms", "Thomas H. Cormen"),
    ]
    for bid, title, author in books:
        svc.add_book(bid, title, author)
    print("[OK] Added books 101 to 105")

    svc.add_student(2001, "Aarav", "aarav@jss.edu")
    svc.add_student(2002, "Diya", "diya@jss.edu")

    # 4. Search demonstration
    matches = svc.search_books("software")
    print(f"[OK] Search 'software' returned {len(matches)} match: {matches[0]['title']}")

    # 5. Issue books and check BR2 / BR4 guards
    _, due = svc.issue_book(102, 2001, date(2026, 10, 1))
    print(f"[OK] Issued book 102 to student 2001 (due {due.isoformat()})")

    try:
        svc.issue_book(102, 2002, date(2026, 10, 1))
    except LibraryError as err:
        print(f"[ERR] {err}")

    svc.issue_book(101, 2001, date(2026, 10, 1))
    svc.issue_book(103, 2001, date(2026, 10, 1))

    try:
        svc.issue_book(104, 2001, date(2026, 10, 1))
    except LibraryError as err:
        print(f"[ERR] {err}")

    # 6. Return book 102 five days late -> Rs. 10 fine
    fine = svc.return_book(102, date(2026, 10, 20))
    print(f"[OK] Returned book 102 (5 days late) -> Fine charged: Rs. {fine}")

    # 7. Summary report
    report = svc.summary_report()
    print(f"[OK] Summary report: {report}")


if __name__ == "__main__":
    run_demo()
