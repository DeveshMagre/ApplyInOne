const { Queue } = require("bullmq");

const emailQueue = new Queue("email-queue", {
  connection: {
    host: process.env.REDIS_HOST,
    port: Number(process.env.REDIS_PORT),
    maxRetriesPerRequest: 1
  }
});

emailQueue.on("error", (error) => {
  console.error("Queue error:", error.message);
});

module.exports = emailQueue;