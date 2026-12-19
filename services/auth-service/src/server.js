require("dotenv").config();

const express = require("express");
const { connectDB } = require("./config/db");

const app = express();

app.use(express.json());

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