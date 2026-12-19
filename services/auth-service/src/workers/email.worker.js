require("dotenv").config();

const { Worker } = require("bullmq");
const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: false
});

const worker = new Worker(
  "email-queue",

  async (job) => {
    if (job.name === "welcome-email") {

      const { name, email } = job.data;

      await transporter.sendMail({
        from: "ApplyInOne <welcome@applyinone.test>",
        to: email,
        subject: "Welcome to ApplyInOne!",
        text: `Hello ${name},

Welcome to ApplyInOne!

Find jobs and apply in one click.

Regards,
Team ApplyInOne`
      });

      console.log(`Email job completed: ${job.id}`);
    }
  },

  {
    connection: {
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
      maxRetriesPerRequest: null
    },
    concurrency: 5
  }
);

worker.on("completed", (job) => {
  console.log(`Job ${job.id} completed`);
});

worker.on("failed", (job, error) => {
  console.log(`Job ${job?.id} failed: ${error.message}`);
});

worker.on("error", (error) => {
  console.error("Worker error:", error.message);
});