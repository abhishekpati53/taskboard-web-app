const dotenv = require("dotenv");

dotenv.config();

const requiredVars = ["JWT_SECRET", "MONGO_URI"];
const missing = requiredVars.filter((key) => !process.env[key] || !process.env[key].trim());

if (missing.length > 0) {
  console.error(
    `[Taskboard] Startup aborted. Missing required environment variable(s): ${missing.join(", ")}`
  );
  console.error("[Taskboard] Copy backend/.env.example to backend/.env and fill in the values.");
  process.exit(1);
}

const NODE_ENV = process.env.NODE_ENV || "development";
const isProduction = NODE_ENV === "production";

module.exports = {
  NODE_ENV,
  isProduction,
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI.trim(),
  JWT_SECRET: process.env.JWT_SECRET.trim(),
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "7d",
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5173",
  COOKIE_NAME: "token",
  getCookieOptions() {
    return {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: "/",
    };
  },
};
