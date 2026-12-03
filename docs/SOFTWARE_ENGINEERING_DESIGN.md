# Software Engineering Design — Library Management System

## 1. Applying Modularity, Abstraction, Cohesion, and Coupling

| Principle | How Applied in Athenaeum | Codebase Mapping |
| :--- | :--- | :--- |
| **Modularity** | Divides the system into four distinct layers — Presentation (`client/` & `main.py`), API (`api/index.py`), Business Logic (`library/services.py`), and Data Access (`library/repository.py`, `library/database.py`, `library/schema.sql`). | `library/`, `api/`, `client/` |
| **Abstraction** | Hides raw SQLite queries and password-hashing internals behind clean service methods (`issue_book()`, `return_book()`, `search_books()`, `calculate_fine()`). | [`library/services.py`](../library/services.py), [`library/database.py`](../library/database.py) |
| **High Cohesion** | Keeps all lending rules (14-day period, max 3 books, ₹2/day fine, availability check) inside `LibraryService`, while all SQL statements stay strictly inside `Repository`. | [`library/services.py`](../library/services.py), [`library/repository.py`](../library/repository.py) |
| **Low Coupling** | `LibraryService` communicates with `Repository` via a clean interface and does not depend on Flask or console I/O; tests run against `:memory:` SQLite with zero server setup. | [`tests/conftest.py`](../tests/conftest.py), [`client/src/api/client.js`](../client/src/api/client.js) |

---

## 2. Major Classes and Attributes

1. **`Book`** (`books` table)
   - `book_id`, `isbn`, `call_number`, `title`, `author`, `publisher`, `publication_year`, `category`, `shelf_location`, `synopsis`, `total_copies`, `available_copies`, `status`
2. **`Student`** (`students` table)
   - `student_id`, `name`, `email`, `password_hash`, `library_card_id`, `department`, `max_borrow_limit`
3. **`Librarian`** (`librarians` table)
   - `librarian_id`, `name`, `username`, `email`, `password_hash`
4. **`Loan`** (`loans` table)
   - `loan_id`, `book_id`, `student_id`, `librarian_id`, `issue_date`, `due_date`, `return_date`, `fine`
5. **`LibraryService` & `Repository`**
   - `LibraryService`: `register_librarian()`, `login()`, `add_book()`, `delete_book()`, `add_student()`, `search_books()`, `issue_book()`, `return_book()`, `calculate_fine()`, `overdue_books()`, `summary_report()`

---

## 3. Class Diagram

```mermaid
classDiagram
    class Librarian {
        +int librarian_id
        +str name
        +str username
        +str email
        -str password_hash
        +login()
        +add_book()
        +issue_book()
        +return_book()
    }

    class Student {
        +int student_id
        +str name
        +str email
        +str library_card_id
        +int max_borrow_limit
        +search_books()
        +view_loans()
    }

    class Book {
        +int book_id
        +str isbn
        +str call_number
        +str title
        +str author
        +str category
        +str shelf_location
        +int total_copies
        +int available_copies
        +str status
    }

    class Loan {
        +int loan_id
        +date issue_date
        +date due_date
        +date return_date
        +int fine
    }

    Student "1" --> "0..*" Loan : borrows
    Book "1" --> "0..*" Loan : issued_in
    Librarian "1" --> "0..*" Loan : records
```

---

## 4. Importance of User-Friendly Interface Design
1. **Faster Book Discovery:** Instant search across title, author, ISBN, call number, and book ID paired with subject tabs and shelf-availability filtering reduces search friction.
2. **Error Prevention:** Checked-out books cannot be re-issued; duplicate active loans and exceeding the 3-book limit return clear feedback messages.
3. **Clear Circulation Feedback:** Active borrowings show exact due dates, overdue days, and automatic ₹2/day fine calculation before and after returning.
4. **Reduced Visual Clutter:** An archival editorial layout with a slide-over book dossier drawer keeps full book details one click away without crowding the catalog.
