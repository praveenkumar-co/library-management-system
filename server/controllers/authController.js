import jwt from "jsonwebtoken";
import config from "../config/env.js";
import User from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { validateLoginInput, validateRegisterInput } from "../utils/validators.js";

function signToken(user) {
  return jwt.sign({ id: user._id, role: user.role }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
}

function serializeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    libraryCardId: user.libraryCardId,
    department: user.department,
    role: user.role,
    maxBorrowLimit: user.maxBorrowLimit,
  };
}

export const register = asyncHandler(async (req, res) => {
  validateRegisterInput(req.body);

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, "An account with this email already exists.");
  }

  const cardSuffix = String(Math.floor(1000 + Math.random() * 9000));
  const user = await User.create({
    name: req.body.name.trim(),
    email: normalizedEmail,
    password: req.body.password,
    libraryCardId: req.body.libraryCardId?.trim() || `LIB-${cardSuffix}`,
    department: req.body.department?.trim() || "Computer Science",
    role: "student",
  });

  const token = signToken(user);
  res.status(201).json({ success: true, token, user: serializeUser(user) });
});

export const login = asyncHandler(async (req, res) => {
  validateLoginInput(req.body);

  const normalizedEmail = req.body.email.trim().toLowerCase();
  const user = await User.findOne({ email: normalizedEmail }).select("+password");

  if (!user || !(await user.comparePassword(req.body.password))) {
    throw new ApiError(401, "Invalid email or password.");
  }

  const token = signToken(user);
  res.status(200).json({ success: true, token, user: serializeUser(user) });
});

export const getProfile = asyncHandler(async (req, res) => {
  res.status(200).json({ success: true, user: serializeUser(req.user) });
});
