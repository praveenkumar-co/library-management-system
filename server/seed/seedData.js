import mongoose from "mongoose";
import config from "../config/env.js";
import User from "../models/User.js";
import Book from "../models/Book.js";
import Loan from "../models/Loan.js";

const SAMPLE_BOOKS = [
  {
    isbn: "978-0262046305",
    callNumber: "QA76.9 .A43",
    title: "Introduction to Algorithms (4th Edition)",
    author: "Thomas H. Cormen, Charles E. Leiserson, Ronald L. Rivest",
    publisher: "MIT Press",
    publicationYear: 2022,
    category: "Algorithms",
    shelfLocation: "Floor 2 · Stack A-12",
    synopsis: "Comprehensive treatment of modern algorithms, graph theory, amortized analysis, and NP-completeness.",
    totalCopies: 5,
    availableCopies: 4,
  },
  {
    isbn: "978-1491950357",
    callNumber: "QA76.76 .D47",
    title: "Designing Data-Intensive Applications",
    author: "Martin Kleppmann",
    publisher: "O'Reilly Media",
    publicationYear: 2017,
    category: "Distributed Systems",
    shelfLocation: "Floor 2 · Stack B-04",
    synopsis: "Foundations of reliability, replication, partitioning, consensus, and stream processing architectures.",
    totalCopies: 4,
    availableCopies: 3,
  },
  {
    isbn: "978-0131103627",
    callNumber: "QA76.73 .C15",
    title: "The C Programming Language (2nd Edition)",
    author: "Brian W. Kernighan, Dennis M. Ritchie",
    publisher: "Prentice Hall",
    publicationYear: 1988,
    category: "Systems",
    shelfLocation: "Floor 1 · Stack C-01",
    synopsis: "The classic reference on ANSI C syntax, pointers, memory model, and standard library idioms.",
    totalCopies: 6,
    availableCopies: 6,
  },
  {
    isbn: "978-0201633610",
    callNumber: "QA76.64 .D47",
    title: "Design Patterns: Elements of Reusable Object-Oriented Software",
    author: "Erich Gamma, Richard Helm, Ralph Johnson, John Vlissides",
    publisher: "Addison-Wesley",
    publicationYear: 1994,
    category: "Software Engineering",
    shelfLocation: "Floor 2 · Stack D-09",
    synopsis: "Catalogs 23 foundational creational, structural, and behavioral patterns for modular OOP systems.",
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    isbn: "978-0134685991",
    callNumber: "QA76.73 .J38",
    title: "Effective Java (3rd Edition)",
    author: "Joshua Bloch",
    publisher: "Addison-Wesley",
    publicationYear: 2018,
    category: "Software Engineering",
    shelfLocation: "Floor 2 · Stack D-14",
    synopsis: "Practical idioms for generics, lambdas, concurrency, serialization, and API design.",
    totalCopies: 4,
    availableCopies: 4,
  },
  {
    isbn: "978-0321573513",
    callNumber: "QA76.9 .D3",
    title: "Database Internals: A Deep Dive into How Distributed Data Systems Work",
    author: "Alex Petrov",
    publisher: "O'Reilly Media",
    publicationYear: 2019,
    category: "Databases",
    shelfLocation: "Floor 2 · Stack B-11",
    synopsis: "Detailed exploration of B-Trees, LSM-Trees, write-ahead logging, and distributed consensus.",
    totalCopies: 2,
    availableCopies: 2,
  },
  {
    isbn: "978-0262510875",
    callNumber: "QA76.6 .A25",
    title: "Structure and Interpretation of Computer Programs",
    author: "Harold Abelson, Gerald Jay Sussman",
    publisher: "MIT Press",
    publicationYear: 1996,
    category: "Computer Science",
    shelfLocation: "Floor 1 · Stack A-03",
    synopsis: "Classic exploration of abstraction, higher-order procedures, metalinguistic interpreters, and register machines.",
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    isbn: "978-0132126953",
    callNumber: "TK5105.5 .T36",
    title: "Computer Networks (5th Edition)",
    author: "Andrew S. Tanenbaum, David J. Wetherall",
    publisher: "Pearson",
    publicationYear: 2011,
    category: "Networking",
    shelfLocation: "Floor 3 · Stack E-07",
    synopsis: "Layered coverage of physical, link, network, transport, and application protocols.",
    totalCopies: 5,
    availableCopies: 5,
  },
  {
    isbn: "978-0134757599",
    callNumber: "QA76.76 .R42",
    title: "Refactoring: Improving the Design of Existing Code (2nd Edition)",
    author: "Martin Fowler",
    publisher: "Addison-Wesley",
    publicationYear: 2018,
    category: "Software Engineering",
    shelfLocation: "Floor 2 · Stack D-18",
    synopsis: "Catalog of safe, incremental refactorings to raise cohesion, reduce coupling, and clarify intent.",
    totalCopies: 3,
    availableCopies: 3,
  },
  {
    isbn: "978-1119800361",
    callNumber: "QA76.76 .O63",
    title: "Operating System Concepts (10th Edition)",
    author: "Abraham Silberschatz, Peter Baer Galvin, Greg Gagne",
    publisher: "Wiley",
    publicationYear: 2018,
    category: "Systems",
    shelfLocation: "Floor 1 · Stack C-09",
    synopsis: "Processes, CPU scheduling, synchronization, deadlocks, virtual memory, and storage internals.",
    totalCopies: 1,
    availableCopies: 0,
  },
];

async function seed() {
  if (!config.mongoUri) {
    console.error("Please set MONGO_URI in server/.env before running the seed script.");
    process.exit(1);
  }

  await mongoose.connect(config.mongoUri);
  console.log("Connected to MongoDB for seeding library catalog...");

  await Loan.deleteMany({});
  await Book.deleteMany({});
  await User.deleteMany({});

  const librarian = await User.create({
    name: "Meera Nair",
    email: "librarian@library.edu",
    password: "Password@123",
    libraryCardId: "STAFF-01",
    department: "Central Library",
    role: "librarian",
  });

  const student = await User.create({
    name: "Rohan Verma",
    email: "student@library.edu",
    password: "Password@123",
    libraryCardId: "LIB-2048",
    department: "Computer Science",
    role: "student",
  });

  const createdBooks = await Book.insertMany(
    SAMPLE_BOOKS.map((book) => ({ ...book, addedBy: librarian._id }))
  );

  // Create 2 realistic sample loans for the student (1 active within due date, 1 overdue by 3 days)
  const now = new Date();
  const inElevenDays = new Date(now.getTime() + 11 * 24 * 60 * 60 * 1000);
  const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
  const seventeenDaysAgo = new Date(now.getTime() - 17 * 24 * 60 * 60 * 1000);

  await Loan.insertMany([
    {
      student: student._id,
      book: createdBooks[0]._id, // Introduction to Algorithms
      issuedAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      dueDate: inElevenDays,
      status: "issued",
    },
    {
      student: student._id,
      book: createdBooks[1]._id, // Designing Data-Intensive Applications (overdue)
      issuedAt: seventeenDaysAgo,
      dueDate: threeDaysAgo,
      status: "issued",
    },
  ]);

  console.log("Seeded library catalog (10 books, 2 active loans) and accounts:");
  console.log("  Student   -> student@library.edu   / Password@123");
  console.log("  Librarian -> librarian@library.edu / Password@123");

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
