# Software Engineering Design — Library Management System

## 1. Applying Modularity, Abstraction, Cohesion, and Coupling

| Principle | How Applied in Athenaeum | Codebase Mapping |
| :--- | :--- | :--- |
| **Modularity** | Divides the application into independent layers — database schemas, pure business services, HTTP controllers, middlewares, and React UI pages — so each component can be built, tested, and maintained separately. | `server/models/`, `server/services/`, `server/controllers/`, `client/src/pages/` |
| **Abstraction** | Hides low-level persistence and validation complexity behind clean interfaces. Controllers call `buildCatalogFilter()` or `calculateOverdueFine()` without embedding regex construction or millisecond arithmetic inside route handlers. | [`catalogService.js`](../server/services/catalogService.js), [`circulationService.js`](../server/services/circulationService.js), [`db.js`](../server/config/db.js) |
| **High Cohesion** | Groups closely related responsibilities together. All lending eligibility (max 3 books, 14-day window), due-date calculation, and ₹2/day fine policies reside strictly inside `circulationService.js` (and `python-lab/library/services.py`), while `CatalogPage.jsx` focuses solely on catalog discovery and actions. | [`circulationService.js`](../server/services/circulationService.js), [`python-lab/library/services.py`](../python-lab/library/services.py) |
| **Low Coupling** | Services are pure functions with zero dependency on Express `req`/`res` or Mongoose connections, and the React UI communicates only through a single Axios client (`api/client.js`). Changing a fine rate or switching UI layout does not ripple across layers. | [`client/src/api/client.js`](../client/src/api/client.js), [`server/utils/asyncHandler.js`](../server/utils/asyncHandler.js) |

---

## 2. Major Classes and Attributes

1. **`User` (Base Member / Student / Librarian)**
   - `id`: ObjectId
   - `name`: String
   - `email`: String (unique)
   - `password`: String (hashed via `bcryptjs`)
   - `libraryCardId`: String
   - `department`: String
   - `role`: Enum (`"student" | "librarian"`)
   - `maxBorrowLimit`: Number
   - Methods: `comparePassword(candidatePassword)`

2. **`Book` (Catalog Volume)**
   - `id`: ObjectId
   - `isbn`: String (unique)
   - `callNumber`: String
   - `title`: String
   - `author`: String
   - `publisher`: String
   - `publicationYear`: Number
   - `category`: String
   - `shelfLocation`: String
   - `synopsis`: String
   - `totalCopies`: Number
   - `availableCopies`: Number
   - `addedBy`: ObjectId (`User`)

3. **`Loan` (Circulation Record)**
   - `id`: ObjectId
   - `student`: ObjectId (`User`)
   - `book`: ObjectId (`Book`)
   - `issuedAt`: Date
   - `dueDate`: Date
   - `returnedAt`: Date | null
   - `status`: Enum (`"issued" | "returned"`)
   - `fineAmount`: Number

4. **`CirculationService` (Domain Logic)**
   - Methods: `calculateDueDate(issueDate, loanDays)`, `calculateOverdueFine(dueDate, returnDate, dailyFine)`, `checkIssueEligibility(...)`

5. **`CatalogService` (Search & Filtering)**
   - Methods: `buildCatalogFilter({ search, category, availableOnly })`

---

## 3. Class Diagram

```mermaid
classDiagram
    class User {
        +ObjectId id
        +String name
        +String email
        -String password
        +String libraryCardId
        +String department
        +String role
        +Number maxBorrowLimit
        +comparePassword(candidate) Boolean
    }

    class Book {
        +ObjectId id
        +String isbn
        +String callNumber
        +String title
        +String author
        +String publisher
        +Number publicationYear
        +String category
        +String shelfLocation
        +Number totalCopies
        +Number availableCopies
    }

    class Loan {
        +ObjectId id
        +Date issuedAt
        +Date dueDate
        +Date returnedAt
        +String status
        +Number fineAmount
    }

    class CirculationService {
        +calculateDueDate(issueDate, loanDays) Date
        +calculateOverdueFine(dueDate, returnDate, dailyFine) Object
        +checkIssueEligibility(params) Object
    }

    User "1" --> "0..*" Loan : borrows
    Book "1" --> "0..*" Loan : issued_in
    User "1" --> "0..*" Book : catalogs (librarian)
    Loan ..> CirculationService : uses
```

---

## 4. Importance of User-Friendly Interface Design

1. **Faster Book Discovery:** Instant search across title, author, ISBN, and call number combined with subject tabs and an "available on shelf" toggle minimizes friction when locating course textbooks.
2. **Error Prevention & Clear Feedback:** Unavailable volumes clearly show `"Checked Out"`, active borrowings display live due-date countdowns and accrued fine warnings, and duplicate issue attempts are prevented with clear inline messages.
3. **Reduced Cognitive Load:** Using an archival editorial layout — serif titles for scannability, monospace call numbers/ISBNs for precision, and a slide-over book dossier drawer — presents rich metadata on demand without cluttering the catalog list.
4. **Accessible Cross-Device Workflows:** Students can issue or return volumes in a single click on desktop or mobile, while librarians manage inventory and campus-wide circulation from one unified ledger.
