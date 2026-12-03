import { ApiError } from "./ApiError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput({ name, email, password }) {
  if (!name || typeof name !== "string" || name.trim().length < 2) {
    throw new ApiError(400, "Full name must be at least 2 characters.");
  }
  if (!email || typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
    throw new ApiError(400, "Please provide a valid email address.");
  }
  if (!password || typeof password !== "string" || password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters.");
  }
}

export function validateLoginInput({ email, password }) {
  if (!email || !EMAIL_REGEX.test(String(email).trim())) {
    throw new ApiError(400, "Valid email is required.");
  }
  if (!password || typeof password !== "string") {
    throw new ApiError(400, "Password is required.");
  }
}

export function validateBookInput({ isbn, title, author, category, totalCopies }) {
  if (!isbn || String(isbn).trim().length < 5) {
    throw new ApiError(400, "A valid ISBN is required.");
  }
  if (!title || String(title).trim().length < 2) {
    throw new ApiError(400, "Book title is required.");
  }
  if (!author || String(author).trim().length < 2) {
    throw new ApiError(400, "Author name is required.");
  }
  if (!category || String(category).trim().length < 2) {
    throw new ApiError(400, "Subject category is required.");
  }
  const copies = Number(totalCopies);
  if (!Number.isInteger(copies) || copies < 1 || copies > 500) {
    throw new ApiError(400, "Total copies must be an integer between 1 and 500.");
  }
}
