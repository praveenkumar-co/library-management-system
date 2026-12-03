import dotenv from "dotenv";

dotenv.config();

const config = {
  port: Number(process.env.PORT) || 5002,
  mongoUri: process.env.MONGO_URI || "",
  jwtSecret: process.env.JWT_SECRET || "library_dev_fallback_secret_change_in_prod",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  loanDays: Number(process.env.LOAN_DAYS) || 14,
  dailyFine: Number(process.env.DAILY_FINE_INR) || 10,
  nodeEnv: process.env.NODE_ENV || "development",
};

export default config;
