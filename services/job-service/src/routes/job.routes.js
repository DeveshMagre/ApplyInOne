const express = require("express");

const {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob
} = require("../controllers/job.controller");

const {
  authenticate,
  authorize
} = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", getJobs);

router.get("/auth-check", authenticate, (req, res) => {
  res.json({
    message: "Authentication successful",
    role: req.user.role
  });
});

router.get("/:id", getJobById);

router.post(
  "/",
  authenticate,
  authorize("RECRUITER", "ADMIN"),
  createJob
);

router.put(
  "/:id",
  authenticate,
  authorize("RECRUITER", "ADMIN"),
  updateJob
);

router.delete(
  "/:id",
  authenticate,
  authorize("RECRUITER", "ADMIN"),
  deleteJob
);

module.exports = router;