import request from "supertest";
import mongoose from "mongoose";

import { createApp } from "../../app.js";
import { Job } from "../../models/job.model.js";
import { JobGroup } from "../../models_new/JobGroup.js";
import {
  connectApiDb,
  clearApiDb,
  disconnectApiDb,
  createUser,
} from "./helpers.js";

const app = createApp();

beforeAll(async () => {
  await connectApiDb();
  await JobGroup.init(); // create the text index used by keyword search
});
afterEach(clearApiDb);
afterAll(disconnectApiDb);

async function makeJob(overrides = {}) {
  return Job.create({
    title: "React Engineer",
    description: "Build React interfaces",
    location: "Bangalore",
    city: "Bangalore",
    country: "India",
    jobType: "Full-time",
    workType: "Remote",
    salary: 2500000,
    skills: ["React", "Node.js"],
    isActive: true,
    status: "active",
    ...overrides,
  });
}

async function makeGroup(overrides = {}) {
  const jobId = new mongoose.Types.ObjectId();
  return JobGroup.create({
    dedupeHash: `hash-${jobId}`,
    displayTitle: "React Engineer",
    normalizedTitle: "react engineer",
    companyName: "Acme Corp",
    normalizedCompany: "acme corp",
    location: "Bangalore",
    normalizedLocation: "bangalore",
    remoteType: "remote",
    jobType: "Full-time",
    skills: ["React", "Node.js"],
    descriptionPreview: "Build React interfaces with Node.js",
    status: "active",
    postedAt: new Date(),
    bestJobId: jobId,
    activeSourceCount: 1,
    ...overrides,
  });
}

describe("jobs: list, search, filter and pagination", () => {
  test("GET /api/v1/job/get lists active jobs", async () => {
    await makeJob();
    await makeJob({ title: "Python Engineer", skills: ["Python"] });

    const res = await request(app).get("/api/v1/job/get");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.jobs).toHaveLength(2);
    expect(res.body.totalJobs).toBe(2);
  });

  test("GET /api/v1/job/get filters by keyword and location", async () => {
    await makeJob({ title: "React Engineer", description: "Build React interfaces" });
    await makeJob({
      title: "Python Engineer",
      description: "Build Python data pipelines",
      skills: ["Python"],
    });

    const res = await request(app)
      .get("/api/v1/job/get")
      .query({ keyword: "React", location: "Bangalore" });
    expect(res.status).toBe(200);
    expect(res.body.jobs).toHaveLength(1);
    expect(res.body.jobs[0].title).toBe("React Engineer");
  });

  test("GET /api/v1/job/search returns grouped cards with pagination metadata", async () => {
    await makeGroup();
    await makeGroup({ dedupeHash: "hash-two", displayTitle: "Backend Engineer" });

    const res = await request(app).get("/api/v1/job/search").query({ limit: 1, page: 2 });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.jobs).toHaveLength(1);
    expect(res.body.pagination).toMatchObject({ page: 2, limit: 1, total: 2, totalPages: 2 });
    expect(res.body.meta.grouped).toBe(true);
  });

  test("GET /api/v1/job/search filters by keyword, location and job type", async () => {
    await makeGroup();
    await makeGroup({
      dedupeHash: "hash-python",
      displayTitle: "Python Engineer",
      normalizedTitle: "python engineer",
      descriptionPreview: "Python data pipelines",
      skills: ["Python"],
      location: "Hyderabad",
      normalizedLocation: "hyderabad",
    });

    const res = await request(app)
      .get("/api/v1/job/search")
      .query({ q: "React", location: "Bangalore", jobType: "Full-time" });
    expect(res.status).toBe(200);
    expect(res.body.jobs).toHaveLength(1);
    expect(res.body.jobs[0].title).toBe("React Engineer");
  });

  test("GET /api/v1/job/search rejects invalid pagination and sort", async () => {
    const badPage = await request(app).get("/api/v1/job/search").query({ page: 0 });
    expect(badPage.status).toBe(400);
    const badSort = await request(app).get("/api/v1/job/search").query({ sort: "random" });
    expect(badSort.status).toBe(400);
  });
});
