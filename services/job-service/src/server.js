require("dotenv").config();

const express = require("express");
const connectDB = require("./config/db");
const jobRoutes = require("./routes/job.routes");
const Job = require("./models/job.model");

const app = express();

app.use(express.json());
app.use("/api/jobs", jobRoutes);
app.get("/health", (req, res) => {
  res.json({
    status: "healthy",
    service: "Job Service"
  });
});

const startServer = async () => {
  await connectDB();

  await Job.init();
  console.log("Job indexes initialized");

  const PORT = process.env.PORT || 4002;

  app.listen(PORT, () => {
    console.log(`Job Service running on port ${PORT}`);
  });
};

startServer();