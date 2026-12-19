const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const redis = require("../config/redis");

const createAccessToken = (userId) => {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    {
      expiresIn: "15m",
      algorithm: "HS256"
    }
  );
};

const getRefreshKey = (token) => {
  const hash = crypto
    .createHash("sha256")
    .update(token)
    .digest("hex");

  return `refresh:${hash}`;
};

const createRefreshToken = async (userId) => {
  const token = crypto.randomBytes(32).toString("hex");

  await redis.set(
    getRefreshKey(token),
    userId,
    "EX",
    7 * 24 * 60 * 60
  );

  return token;
};

module.exports = {
  createAccessToken,
  createRefreshToken,
  getRefreshKey
};