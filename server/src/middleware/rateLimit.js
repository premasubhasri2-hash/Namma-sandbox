import rateLimit from "express-rate-limit";

// Slows down password guessing: at most 20 attempts per 15 minutes per IP.
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: "Too many attempts. Please try again in a few minutes." } },
});

// Every AI request calls Gemini, which is metered. At most 30 per 15 minutes
// per IP keeps one person (or a stuck script) from using up the free quota.
export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: { message: "Too many AI requests. Please wait a few minutes and try again." } },
});