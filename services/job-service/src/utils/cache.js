const redis = require("../config/redis");
const crypto = require("crypto");

const getCachedJobs = async (query) => {
  try {
    const version = await redis.get("jobs:list:version") || "0";

    const hash = crypto
      .createHash("sha256")
      .update(JSON.stringify(query))
      .digest("hex");

    const key = `jobs:list:${version}:${hash}`;

    const cached = await redis.get(key);

    return {
      key,
      data: cached ? JSON.parse(cached) : null
    };

  } catch (error) {
    return { key: null, data: null };
  }
};

const cacheJobs = async (key, data) => {
  if (!key) return;

  try {
    await redis.set(
      key,
      JSON.stringify(data),
      "EX",
      60
    );
  } catch (error) {
    console.error("Cache write failed");
  }
};

const invalidateJobsCache = async () => {
  try {
    await redis.incr("jobs:list:version");
  } catch (error) {
    console.error("Cache invalidation failed");
  }
};

module.exports = {
  getCachedJobs,
  cacheJobs,
  invalidateJobsCache
};