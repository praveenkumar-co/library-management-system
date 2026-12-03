const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Pure circulation domain service: high cohesion around lending rules,
 * due dates, and fine computation; zero coupling to Express or Mongoose.
 */
export function calculateDueDate(issueDate = new Date(), loanDays = 14) {
  const date = new Date(issueDate);
  date.setUTCDate(date.getUTCDate() + loanDays);
  return date;
}

export function calculateOverdueFine(dueDate, returnDate = new Date(), dailyFine = 10) {
  const due = new Date(dueDate).getTime();
  const returned = new Date(returnDate).getTime();
  if (returned <= due) return { overdueDays: 0, fineAmount: 0 };

  const overdueDays = Math.ceil((returned - due) / MS_PER_DAY);
  return {
    overdueDays,
    fineAmount: overdueDays * dailyFine,
  };
}

export function checkIssueEligibility({
  availableCopies,
  activeLoanCount,
  maxBorrowLimit = 5,
  alreadyIssuedToStudent = false,
}) {
  if (alreadyIssuedToStudent) {
    return { allowed: false, statusCode: 409, reason: "You already have an active copy of this book." };
  }
  if (availableCopies <= 0) {
    return { allowed: false, statusCode: 409, reason: "All copies of this book are currently issued." };
  }
  if (activeLoanCount >= maxBorrowLimit) {
    return {
      allowed: false,
      statusCode: 400,
      reason: `Borrow limit reached (${maxBorrowLimit} active books maximum). Please return a book first.`,
    };
  }
  return { allowed: true };
}
