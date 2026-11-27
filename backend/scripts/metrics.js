/**
 * Runtime metrics. Never hardcodes counts: everything is read from MongoDB
 * or discovered from the Express router.
 *
 *   npm run metrics:endpoints
 *   npm run metrics:counts       (needs MONGO_URI)
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import createApp from "../app.js";
import { Job } from "../models/job.model.js";
import { JobGroup } from "../models_new/JobGroup.js";
import { User } from "../models/user.model.js";
import { ResumeAnalysis } from "../models_new/ResumeAnalysis.js";

const CLOSED_STATUSES = ["expired", "filled", "removed", "error"];

function endpointMetrics() {
  const spec = createApp().get("openApiSpec");
  const paths = Object.keys(spec.paths || {});
  const operations = paths.reduce((n, p) => n + Object.keys(spec.paths[p]).length, 0);
  return { openapi: spec.openapi, paths: paths.length, operations };
}

async function countMetrics() {
  if (!process.env.MONGO_URI) {
    throw new Error("MONGO_URI is not set; cannot measure database counts");
  }
  await mongoose.connect(process.env.MONGO_URI);
  try {
    const [jobs, activeJobs, jobGroups, activeGroups, users, resumeAnalyses] =
      await Promise.all([
        Job.countDocuments({}),
        Job.countDocuments({
          isActive: { $ne: false },
          status: { $nin: CLOSED_STATUSES },
        }),
        JobGroup.countDocuments({}),
        JobGroup.countDocuments({ status: "active" }),
        User.countDocuments({}),
        ResumeAnalysis.countDocuments({}),
      ]);
    return {
      jobs,
      activeJobs,
      jobGroups,
      activeJobGroups: activeGroups,
      users,
      resumeAnalyses,
    };
  } finally {
    await mongoose.disconnect();
  }
}

const mode = process.argv[2] || "counts";
try {
  if (mode === "endpoints") {
    console.log(JSON.stringify(endpointMetrics(), null, 2));
  } else {
    console.log(JSON.stringify(await countMetrics(), null, 2));
  }
} catch (err) {
  console.error(`metrics (${mode}) failed:`, err.message);
  process.exitCode = 1;
}
