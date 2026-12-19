const authBreaker = require("../utils/authBreaker");

const authenticate = async (req, res, next) => {
  const token = req.headers.authorization;

  if (!token?.startsWith("Bearer ")) {
    return res.status(401).json({
      message: "Token required"
    });
  }

  try {
    const result = await authBreaker.fire(token);

    if (result.status === 401) {
      return res.status(401).json({
        message: "Invalid or expired token"
      });
    }

    if (result.status === 429) {
      return res.status(429).json({
        message: "Too many requests"
      });
    }

    req.user = result.user;

    next();

  } catch (error) {
    return res.status(503).json({
      message: "Authentication service unavailable. Try again later."
    });
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: "Access denied"
      });
    }

    next();
  };
};

module.exports = { authenticate, authorize };