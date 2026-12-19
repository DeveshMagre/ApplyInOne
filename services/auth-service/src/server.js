require("dotenv").config();

const express = require("express");
const { connectDB } = require("./config/db");
const authRoutes = require("./routes/auth.routes");
const {
  apiLimiter
} = require("./middleware/rateLimit.middleware");

const app = express();

app.use(express.json());
app.use("/api/auth", apiLimiter, authRoutes);

app.get("/", (req, res) => {
  res.send("ApplyInOne Auth Service");
});

const startServer = async () => {
  await connectDB();

  app.listen(process.env.PORT || 4001, () => {
    console.log("Auth service running on port 4001");
   
  });
};

startServer();