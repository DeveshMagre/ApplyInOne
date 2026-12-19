const { rateLimit } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const redis = require("../config/redis");

const createLimiter = (prefix, limit, windowMs) => {
  return rateLimit({
    windowMs,
    limit,

    standardHeaders: "draft-7",
    legacyHeaders: false,

    store: new RedisStore({
      prefix: `rate-limit:${prefix}:`,
      sendCommand: (...args) => redis.call(...args)
    }),

    message: {
      message: "Too many requests. Please try again later."
    }
  });
};

const apiLimiter = createLimiter("api", 100, 60 * 1000);

const loginLimiter = createLimiter("login", 5, 60 * 1000);

const registerLimiter = createLimiter("register", 3, 60 * 1000);

module.exports = {
  apiLimiter,
  loginLimiter,
  registerLimiter
};