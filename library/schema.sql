CREATE TABLE IF NOT EXISTS librarians (
  librarian_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS students (
  student_id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT DEFAULT '',
  library_card_id TEXT DEFAULT '',
  department TEXT DEFAULT 'Computer Science',
  max_borrow_limit INTEGER NOT NULL DEFAULT 3
);

CREATE TABLE IF NOT EXISTS books (
  book_id INTEGER PRIMARY KEY AUTOINCREMENT,
  isbn TEXT DEFAULT '',
  call_number TEXT DEFAULT 'GEN-101',
  title TEXT NOT NULL,
  author TEXT NOT NULL,
  publisher TEXT DEFAULT 'Academic Press',
  publication_year INTEGER DEFAULT 2024,
  category TEXT DEFAULT 'Computer Science',
  shelf_location TEXT DEFAULT 'Floor 1 · Main Stack',
  synopsis TEXT DEFAULT '',
  total_copies INTEGER NOT NULL DEFAULT 1,
  available_copies INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available', 'Issued'))
);

CREATE TABLE IF NOT EXISTS loans (
  loan_id INTEGER PRIMARY KEY AUTOINCREMENT,
  book_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  librarian_id INTEGER NOT NULL,
  issue_date TEXT NOT NULL,
  due_date TEXT NOT NULL,
  return_date TEXT DEFAULT NULL,
  fine INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (book_id) REFERENCES books(book_id),
  FOREIGN KEY (student_id) REFERENCES students(student_id),
  FOREIGN KEY (librarian_id) REFERENCES librarians(librarian_id)
);
