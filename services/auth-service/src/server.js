require("dotenv").config();

const express = require("express");
const os = require("os");
const { connectDB } = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const { apiLimiter } = require("./middleware/rateLimit.middleware");

const app = express();

app.set("trust proxy", 2);

app.use(express.json());

app.use("/api/auth", apiLimiter, authRoutes);

app.get("/", (req, res) => {
  res.send("ApplyInOne Auth Service");
});

const startServer = async () => {
  await connectDB();

  const PORT = process.env.PORT || 4001;

  app.listen(PORT, () => {
    console.log(`Auth service running on port ${PORT}`);
    console.log(`Instance ID: ${os.hostname()}`);
  });
};

startServer();