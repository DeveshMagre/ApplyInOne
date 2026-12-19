const express = require("express");
const { register, login ,refresh , logout } = require("../controllers/auth.controller");
const authenticate = require("../middleware/auth.middleware");
const authorize = require("../middleware/rbac.middleware");
const {
  loginLimiter,
  registerLimiter
} = require("../middleware/rateLimit.middleware");

const os = require("os");





const router = express.Router();


router.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    instance: os.hostname()
  });
});

router.post("/register", registerLimiter, register);
router.post("/login", loginLimiter, login);
router.post("/refresh", refresh);
router.post("/logout", logout);

router.get("/profile", authenticate, (req, res) => {
  res.json(req.user);
});

router.get(
  "/admin",
  authenticate,
  authorize("ADMIN"),
  (req, res) => {
    res.json({ message: "Welcome Admin" });
  }
);

router.get(
  "/recruiter",
  authenticate,
  authorize("RECRUITER", "ADMIN"),
  (req, res) => {
    res.json({ message: "Welcome Recruiter" });
  }
);

module.exports = router;