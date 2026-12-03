import Book from "../models/Book.js";
import Loan from "../models/Loan.js";
import { buildCatalogFilter } from "../services/catalogService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateBookInput } from "../utils/validators.js";

export const listBooks = asyncHandler(async (req, res) => {
  const filter = buildCatalogFilter(req.query);

  const [books, categories, allBooksSummary, myActiveLoans] = await Promise.all([
    Book.find(filter).sort({ title: 1 }).lean(),
    Book.distinct("category"),
    Book.aggregate([
      {
        $group: {
          _id: null,
          totalTitles: { $sum: 1 },
          totalCopies: { $sum: "$totalCopies" },
          availableCopies: { $sum: "$availableCopies" },
        },
      },
    ]),
    Loan.find({ student: req.user._id, status: "issued" }).lean(),
  ]);

  const activeLoanByBook = new Map(myActiveLoans.map((l) => [String(l.book), l]));

  const enrichedBooks = books.map((book) => {
    const myLoan = activeLoanByBook.get(String(book._id));
    return {
      ...book,
      issuedToMe: Boolean(myLoan),
      myLoanId: myLoan?._id || null,
      myDueDate: myLoan?.dueDate || null,
    };
  });

  const stats = allBooksSummary[0] || {
    totalTitles: 0,
    totalCopies: 0,
    availableCopies: 0,
  };

  res.status(200).json({
    success: true,
    books: enrichedBooks,
    categories: categories.sort(),
    stats: {
      totalTitles: stats.totalTitles,
      totalCopies: stats.totalCopies,
      availableCopies: stats.availableCopies,
      myActiveLoans: myActiveLoans.length,
    },
  });
});

export const getBookById = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id).lean();
  if (!book) {
    throw new ApiError(404, "Book not found in catalog.");
  }

  const activeLoan = await Loan.findOne({
    student: req.user._id,
    book: book._id,
    status: "issued",
  }).lean();

  res.status(200).json({
    success: true,
    book: {
      ...book,
      issuedToMe: Boolean(activeLoan),
      myLoanId: activeLoan?._id || null,
      myDueDate: activeLoan?.dueDate || null,
    },
  });
});

export const createBook = asyncHandler(async (req, res) => {
  validateBookInput(req.body);

  const totalCopies = Number(req.body.totalCopies);
  const book = await Book.create({
    isbn: req.body.isbn.trim(),
    callNumber: req.body.callNumber?.trim() || "GEN-100",
    title: req.body.title.trim(),
    author: req.body.author.trim(),
    publisher: req.body.publisher?.trim() || "Academic Press",
    publicationYear: Number(req.body.publicationYear) || new Date().getFullYear(),
    category: req.body.category.trim(),
    shelfLocation: req.body.shelfLocation?.trim() || "Floor 1 · Main Stack",
    synopsis: req.body.synopsis?.trim() || "",
    totalCopies,
    availableCopies: totalCopies,
    addedBy: req.user._id,
  });

  res.status(201).json({ success: true, book });
});

export const updateBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    throw new ApiError(404, "Book not found in catalog.");
  }

  if (req.body.totalCopies !== undefined) {
    const newTotal = Number(req.body.totalCopies);
    const issuedCount = book.totalCopies - book.availableCopies;
    if (!Number.isInteger(newTotal) || newTotal < 1) {
      throw new ApiError(400, "Total copies must be at least 1.");
    }
    if (newTotal < issuedCount) {
      throw new ApiError(
        400,
        `Total copies cannot be less than currently issued copies (${issuedCount}).`
      );
    }
    book.totalCopies = newTotal;
    book.availableCopies = newTotal - issuedCount;
  }

  const editableFields = [
    "isbn",
    "callNumber",
    "title",
    "author",
    "publisher",
    "publicationYear",
    "category",
    "shelfLocation",
    "synopsis",
  ];
  for (const field of editableFields) {
    if (req.body[field] !== undefined) {
      book[field] = req.body[field];
    }
  }

  await book.save();
  res.status(200).json({ success: true, book });
});

export const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);
  if (!book) {
    throw new ApiError(404, "Book not found in catalog.");
  }

  const activeLoans = await Loan.countDocuments({ book: book._id, status: "issued" });
  if (activeLoans > 0) {
    throw new ApiError(409, "Cannot remove a book while copies are currently issued.");
  }

  await Loan.deleteMany({ book: book._id });
  await book.deleteOne();

  res.status(200).json({ success: true, message: "Book removed from catalog." });
});
