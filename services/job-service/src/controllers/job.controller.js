const Job = require("../models/job.model");
const mongoose = require("mongoose");

const {
  getCachedJobs,
  cacheJobs,
  invalidateJobsCache
} = require("../utils/cache");

const allowedFields = [
  "title",
  "company",
  "description",
  "location",
  "skills",
  "experience",
  "salary",
  "jobType",
  "workMode",
  "status"
];

const getJobData = (body) => {
  const data = {};

  for (const field of allowedFields) {
    if (Object.hasOwn(body, field)) {
      data[field] = body[field];
    }
  }

  return data;
};

const handleError = (error, res) => {
  if (
    error.name === "ValidationError" ||
    error.name === "CastError"
  ) {
    return res.status(400).json({
      message: "Invalid job data"
    });
  }

  console.error(error.message);

  return res.status(500).json({
    message: "Internal server error"
  });
};

// CREATE JOB
const createJob = async (req, res) => {
  try {
    const data = getJobData(req.body || {});

    if (data.salary?.min > data.salary?.max) {
      return res.status(400).json({
        message: "Invalid salary range"
      });
    }

    const job = await Job.create({
      ...data,
      recruiterId: req.user.id
    });

    // Invalidate cache after creating a job
    await invalidateJobsCache();

    return res.status(201).json({
      message: "Job created successfully",
      job
    });

  } catch (error) {
    return handleError(error, res);
  }
};

// GET ALL OPEN JOBS
const getJobs = async (req, res) => {
  try {
    const {
      search,
      location,
      jobType,
      workMode,
      experience,
      sort = "newest",
      page = "1",
      limit = "10"
    } = req.query;

    const pageNumber = Number(page);
    const pageSize = Number(limit);

    // VALIDATE PAGINATION
    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      pageNumber > 1000 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 50
    ) {
      return res.status(400).json({
        message: "Invalid pagination parameters"
      });
    }

    const filter = {
      status: "OPEN"
    };

    // SEARCH
    if (typeof search === "string" && search.trim()) {
      filter.$text = {
        $search: search.trim().slice(0, 200)
      };
    }

    // FILTERING
    if (typeof location === "string") {
      filter.location = location.trim().toLowerCase();
    }

    if (typeof jobType === "string") {
      filter.jobType = jobType;
    }

    if (typeof workMode === "string") {
      filter.workMode = workMode;
    }

    if (typeof experience === "string" && experience.trim()) {
      const years = Number(experience);

      if (!Number.isFinite(years) || years < 0) {
        return res.status(400).json({
          message: "Invalid experience"
        });
      }

      filter.experience = { $lte: years };
    }

    // SORTING
    const sortOptions = {
      newest: { createdAt: -1, _id: -1 },
      oldest: { createdAt: 1, _id: 1 },
      "salary-high": { "salary.max": -1, _id: -1 },
      "salary-low": { "salary.min": 1, _id: 1 }
    };

    const sortBy = Object.hasOwn(sortOptions, sort)
      ? sortOptions[sort]
      : sortOptions.newest;

    // PAGINATION
    const skip = (pageNumber - 1) * pageSize;

    // CHECK REDIS CACHE
    const cached = await getCachedJobs({
      filter,
      sortBy,
      pageNumber,
      pageSize
    });

    // CACHE HIT
    if (cached.data) {
      res.set("X-Cache", "HIT");

      return res.json(cached.data);
    }

    // CACHE MISS - QUERY DATABASE
    const [jobs, totalJobs] = await Promise.all([
      Job.find(filter)
        .sort(sortBy)
        .skip(skip)
        .limit(pageSize)
        .lean(),

      Job.countDocuments(filter)
    ]);

    const result = {
      jobs,
      pagination: {
        totalJobs,
        currentPage: pageNumber,
        limit: pageSize,
        totalPages: Math.ceil(totalJobs / pageSize)
      }
    };

    // STORE RESULT IN REDIS
    await cacheJobs(cached.key, result);

    res.set("X-Cache", cached.key ? "MISS" : "BYPASS");

    return res.json(result);

  } catch (error) {
    return handleError(error, res);
  }
};

// GET JOB BY ID
const getJobById = async (req, res) => {
  try {
    if (!mongoose.isObjectIdOrHexString(req.params.id)) {
      return res.status(400).json({
        message: "Invalid job ID"
      });
    }

    const job = await Job.findOne({
      _id: req.params.id,
      status: "OPEN"
    });

    if (!job) {
      return res.status(404).json({
        message: "Job not found"
      });
    }

    return res.json(job);

  } catch (error) {
    return handleError(error, res);
  }
};

// UPDATE JOB
const updateJob = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id
    };

    if (req.user.role !== "ADMIN") {
      filter.recruiterId = req.user.id;
    }

    const data = getJobData(req.body || {});

    if (data.salary?.min > data.salary?.max) {
      return res.status(400).json({
        message: "Invalid salary range"
      });
    }

    const job = await Job.findOneAndUpdate(
      filter,
      { $set: data },
      {
        new: true,
        runValidators: true
      }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found or access denied"
      });
    }

    // Invalidate cache after updating a job
    await invalidateJobsCache();

    return res.json({
      message: "Job updated successfully",
      job
    });

  } catch (error) {
    return handleError(error, res);
  }
};

// CLOSE JOB (SOFT DELETE)
const deleteJob = async (req, res) => {
  try {
    const filter = {
      _id: req.params.id
    };

    if (req.user.role !== "ADMIN") {
      filter.recruiterId = req.user.id;
    }

    const job = await Job.findOneAndUpdate(
      filter,
      { $set: { status: "CLOSED" } },
      { new: true }
    );

    if (!job) {
      return res.status(404).json({
        message: "Job not found or access denied"
      });
    }

    // Invalidate cache after closing a job
    await invalidateJobsCache();

    return res.json({
      message: "Job closed successfully"
    });

  } catch (error) {
    return handleError(error, res);
  }
};

module.exports = {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob
};