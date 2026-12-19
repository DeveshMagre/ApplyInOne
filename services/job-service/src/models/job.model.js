const mongoose = require("mongoose");

const jobSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },

    company: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true
    },

    location: {
      type: String,
      required: true,
      trim: true,
      lowercase: true
    },

    skills: [String],

    experience: {
      type: Number,
      min: 0,
      required: true
    },

    salary: {
      min: { type: Number, min: 0 },
      max: { type: Number, min: 0 }
    },

    jobType: {
      type: String,
      enum: ["FULL_TIME", "PART_TIME", "INTERNSHIP", "CONTRACT"],
      default: "FULL_TIME"
    },

    workMode: {
      type: String,
      enum: ["REMOTE", "HYBRID", "ONSITE"],
      default: "ONSITE"
    },

    recruiterId: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["OPEN", "CLOSED"],
      default: "OPEN"
    }
  },

  {
    timestamps: true
  }
);

// Database indexes
jobSchema.index({ status: 1, createdAt: -1, _id: -1 });

jobSchema.index({ status: 1, location: 1, createdAt: -1 });

jobSchema.index({ recruiterId: 1, createdAt: -1 });

// Text search index
jobSchema.index({
  title: "text",
  company: "text",
  description: "text",
  skills: "text"
});

module.exports = mongoose.model("Job", jobSchema);