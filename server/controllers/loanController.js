import config from "../config/env.js";
import Book from "../models/Book.js";
import Loan from "../models/Loan.js";
import {
  calculateDueDate,
  calculateOverdueFine,
  checkIssueEligibility,
} from "../services/circulationService.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const issueBook = asyncHandler(async (req, res) => {
  const { bookId } = req.body;
  if (!bookId) {
    throw new ApiError(400, "Book identifier is required.");
  }

  const [book, activeLoanCount, existingSameBook] = await Promise.all([
    Book.findById(bookId),
    Loan.countDocuments({ student: req.user._id, status: "issued" }),
    Loan.findOne({ student: req.user._id, book: bookId, status: "issued" }),
  ]);

  if (!book) {
    throw new ApiError(404, "Requested book does not exist in catalog.");
  }

  const eligibility = checkIssueEligibility({
    availableCopies: book.availableCopies,
    activeLoanCount,
    maxBorrowLimit: req.user.maxBorrowLimit || 5,
    alreadyIssuedToStudent: Boolean(existingSameBook),
  });

  if (!eligibility.allowed) {
    throw new ApiError(eligibility.statusCode, eligibility.reason);
  }

  // Atomic decrement prevents race condition on the final copy
  const updatedBook = await Book.findOneAndUpdate(
    { _id: book._id, availableCopies: { $gt: 0 } },
    { $inc: { availableCopies: -1 } },
    { new: true }
  );

  if (!updatedBook) {
    throw new ApiError(409, "All copies of this book were just issued.");
  }

  const issuedAt = new Date();
  const dueDate = calculateDueDate(issuedAt, config.loanDays);

  const loan = await Loan.create({
    student: req.user._id,
    book: book._id,
    issuedAt,
    dueDate,
    status: "issued",
    fineAmount: 0,
  });

  const populated = await Loan.findById(loan._id)
    .populate("book", "title author isbn callNumber shelfLocation category")
    .lean();

  res.status(201).json({
    success: true,
    loan: populated,
    availableCopies: updatedBook.availableCopies,
  });
});

export const returnBook = asyncHandler(async (req, res) => {
  const loan = await Loan.findById(req.params.id);
  if (!loan) {
    throw new ApiError(404, "Loan record not found.");
  }

  const isBorrower = String(loan.student) === String(req.user._id);
  if (!isBorrower && req.user.role !== "librarian") {
    throw new ApiError(403, "You are not authorized to return this loan.");
  }

  if (loan.status === "returned") {
    throw new ApiError(409, "This book has already been returned.");
  }

  const returnedAt = new Date();
  const { overdueDays, fineAmount } = calculateOverdueFine(
    loan.dueDate,
    returnedAt,
    config.dailyFine
  );

  loan.status = "returned";
  loan.returnedAt = returnedAt;
  loan.fineAmount = fineAmount;
  await loan.save();

  await Book.findByIdAndUpdate(loan.book, { $inc: { availableCopies: 1 } });

  const populated = await Loan.findById(loan._id)
    .populate("book", "title author isbn callNumber shelfLocation category")
    .populate("student", "name email libraryCardId department")
    .lean();

  res.status(200).json({
    success: true,
    loan: populated,
    overdueDays,
    fineAmount,
  });
});

export const getMyLoans = asyncHandler(async (req, res) => {
  const loans = await Loan.find({ student: req.user._id })
    .populate("book", "title author isbn callNumber shelfLocation category")
    .sort({ status: 1, issuedAt: -1 })
    .lean();

  const now = new Date();
  const enriched = loans.map((loan) => {
    if (loan.status === "returned") return loan;
    const { overdueDays, fineAmount } = calculateOverdueFine(loan.dueDate, now, config.dailyFine);
    return {
      ...loan,
      overdueDays,
      accruedFine: fineAmount,
    };
  });

  res.status(200).json({ success: true, loans: enriched });
});

export const getAllLoans = asyncHandler(async (_req, res) => {
  const loans = await Loan.find()
    .populate("student", "name email libraryCardId department")
    .populate("book", "title author isbn callNumber")
    .sort({ status: 1, issuedAt: -1 })
    .lean();

  const now = new Date();
  const enriched = loans.map((loan) => {
    if (loan.status === "returned") return loan;
    const { overdueDays, fineAmount } = calculateOverdueFine(loan.dueDate, now, config.dailyFine);
    return {
      ...loan,
      overdueDays,
      accruedFine: fineAmount,
    };
  });

  res.status(200).json({ success: true, loans: enriched });
});
