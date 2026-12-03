"""Seeds initial SQLite catalog, demo student/librarian accounts, and sample loans if empty."""

from datetime import date, timedelta

from .repository import Repository
from .services import hash_password

SAMPLE_BOOKS = [
    {
        "isbn": "978-0262046305",
        "call_number": "QA76.9 .A43",
        "title": "Introduction to Algorithms (4th Edition)",
        "author": "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest",
        "publisher": "MIT Press",
        "publication_year": 2022,
        "category": "Algorithms",
        "shelf_location": "Floor 2 · Stack A-12",
        "synopsis": "Comprehensive treatment of modern algorithms, graph theory, amortized analysis, and NP-completeness.",
        "total_copies": 5,
        "available_copies": 4,
    },
    {
        "isbn": "978-1491950357",
        "call_number": "QA76.76 .D47",
        "title": "Designing Data-Intensive Applications",
        "author": "Martin Kleppmann",
        "publisher": "O'Reilly Media",
        "publication_year": 2017,
        "category": "Distributed Systems",
        "shelf_location": "Floor 2 · Stack B-04",
        "synopsis": "Foundations of reliability, replication, partitioning, consensus, and stream processing architectures.",
        "total_copies": 4,
        "available_copies": 3,
    },
    {
        "isbn": "978-0131103627",
        "call_number": "QA76.73 .C15",
        "title": "The C Programming Language (2nd Edition)",
        "author": "Brian W. Kernighan, Dennis M. Ritchie",
        "publisher": "Prentice Hall",
        "publication_year": 1988,
        "category": "Systems",
        "shelf_location": "Floor 1 · Stack C-01",
        "synopsis": "Classic reference on ANSI C syntax, pointers, memory model, and standard library idioms.",
        "total_copies": 6,
        "available_copies": 6,
    },
    {
        "isbn": "978-0201633610",
        "call_number": "QA76.64 .D47",
        "title": "Design Patterns: Elements of Reusable Object-Oriented Software",
        "author": "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
        "publisher": "Addison-Wesley",
        "publication_year": 1994,
        "category": "Software Engineering",
        "shelf_location": "Floor 2 · Stack D-09",
        "synopsis": "Catalogs 23 foundational creational, structural, and behavioral patterns for modular OOP systems.",
        "total_copies": 3,
        "available_copies": 3,
    },
    {
        "isbn": "978-0134685991",
        "call_number": "QA76.73 .J38",
        "title": "Effective Java (3rd Edition)",
        "author": "Joshua Bloch",
        "publisher": "Addison-Wesley",
        "publication_year": 2018,
        "category": "Software Engineering",
        "shelf_location": "Floor 2 · Stack D-14",
        "synopsis": "Practical idioms for generics, lambdas, concurrency, serialization, and API design.",
        "total_copies": 4,
        "available_copies": 4,
    },
    {
        "isbn": "978-0321573513",
        "call_number": "QA76.9 .D3",
        "title": "Database Internals: A Deep Dive into How Distributed Data Systems Work",
        "author": "Alex Petrov",
        "publisher": "O'Reilly Media",
        "publication_year": 2019,
        "category": "Databases",
        "shelf_location": "Floor 2 · Stack B-11",
        "synopsis": "Detailed exploration of B-Trees, LSM-Trees, write-ahead logging, and distributed consensus.",
        "total_copies": 2,
        "available_copies": 2,
    },
    {
        "isbn": "978-0262510875",
        "call_number": "QA76.6 .A25",
        "title": "Structure and Interpretation of Computer Programs",
        "author": "Harold Abelson, Gerald Jay Sussman",
        "publisher": "MIT Press",
        "publication_year": 1996,
        "category": "Computer Science",
        "shelf_location": "Floor 1 · Stack A-03",
        "synopsis": "Classic exploration of abstraction, higher-order procedures, and metalinguistic interpreters.",
        "total_copies": 3,
        "available_copies": 3,
    },
    {
        "isbn": "978-0132126953",
        "call_number": "TK5105.5 .T36",
        "title": "Computer Networks (5th Edition)",
        "author": "Andrew S. Tanenbaum, David J. Wetherall",
        "publisher": "Pearson",
        "publication_year": 2011,
        "category": "Networking",
        "shelf_location": "Floor 3 · Stack E-07",
        "synopsis": "Layered coverage of physical, link, network, transport, and application protocols.",
        "total_copies": 5,
        "available_copies": 5,
    },
    {
        "isbn": "978-0134757599",
        "call_number": "QA76.76 .R42",
        "title": "Refactoring: Improving the Design of Existing Code (2nd Edition)",
        "author": "Martin Fowler",
        "publisher": "Addison-Wesley",
        "publication_year": 2018,
        "category": "Software Engineering",
        "shelf_location": "Floor 2 · Stack D-18",
        "synopsis": "Catalog of safe, incremental refactorings to raise cohesion, reduce coupling, and clarify intent.",
        "total_copies": 3,
        "available_copies": 3,
    },
    {
        "isbn": "978-1119800361",
        "call_number": "QA76.76 .O63",
        "title": "Operating System Concepts (10th Edition)",
        "author": "Abraham Silberschatz, Peter Baer Galvin, Greg Gagne",
        "publisher": "Wiley",
        "publication_year": 2018,
        "category": "Systems",
        "shelf_location": "Floor 1 · Stack C-09",
        "synopsis": "Processes, CPU scheduling, synchronization, deadlocks, virtual memory, and storage internals.",
        "total_copies": 1,
        "available_copies": 0,
    },
]


def ensure_seeded(repo: Repository) -> None:
    if repo.get_first_librarian() is not None:
        return

    librarian_id = repo.create_librarian(
        name="Meera Nair",
        username="librarian",
        password_hash=hash_password("Password@123"),
        email="librarian@library.edu",
    )

    student_id = repo.create_student(
        student_id=None,
        name="Rohan Verma",
        email="student@library.edu",
        password_hash=hash_password("Password@123"),
        library_card_id="LIB-2048",
        department="Computer Science",
        max_borrow_limit=3,
    )

    book_ids = []
    for item in SAMPLE_BOOKS:
        bid = repo.create_book(book_id=None, **item)
        book_ids.append(bid)

    today = date.today()
    # Two sample loans: 1 active within due date, 1 overdue by 3 days
    repo.conn.execute(
        "INSERT INTO loans (book_id, student_id, librarian_id, issue_date, due_date) VALUES (?, ?, ?, ?, ?)",
        (
            book_ids[0],
            student_id,
            librarian_id,
            (today - timedelta(days=3)).isoformat(),
            (today + timedelta(days=11)).isoformat(),
        ),
    )
    repo.conn.execute(
        "INSERT INTO loans (book_id, student_id, librarian_id, issue_date, due_date) VALUES (?, ?, ?, ?, ?)",
        (
            book_ids[1],
            student_id,
            librarian_id,
            (today - timedelta(days=17)).isoformat(),
            (today - timedelta(days=3)).isoformat(),
        ),
    )
    repo.conn.commit()
