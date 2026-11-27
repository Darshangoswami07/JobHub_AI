import request from "supertest";

import { createApp } from "../../app.js";
import { Job } from "../../models/job.model.js";
import {
  connectApiDb,
  clearApiDb,
  disconnectApiDb,
  createUser,
  createCompany,
  bearer,
} from "./helpers.js";

const app = createApp();

beforeAll(connectApiDb);
afterEach(clearApiDb);
afterAll(disconnectApiDb);

const jobPayload = (companyId) => ({
  title: "Senior Node.js Engineer",
  description: "Own backend services and APIs",
  location: "Bangalore",
  jobType: "Full-time",
  workType: "Remote",
  salary: 3000000,
  position: 2,
  companyId: String(companyId),
});

describe("recruiter and admin authorization", () => {
  test("POST /api/v1/job/post rejects an anonymous request", async () => {
    const res = await request(app).post("/api/v1/job/post").send({});
    expect(res.status).toBe(401);
  });

  test("POST /api/v1/job/post rejects a job seeker even with a valid token", async () => {
    const seeker = await createUser({ email: "seeker@role.test" });
    const company = await createCompany(seeker._id);
    const res = await request(app)
      .post("/api/v1/job/post")
      .set("Authorization", bearer(seeker._id))
      .send(jobPayload(company._id));
    expect(res.status).toBe(403);
    expect(res.body.message).toMatch(/recruiter/i);
    expect(await Job.countDocuments({})).toBe(0);
  });

  test("POST /api/v1/job/post succeeds for a recruiter and creates the job", async () => {
    const recruiter = await createUser({
      email: "recruiter@role.test",
      roles: { jobSeeker: false, recruiter: true },
    });
    const company = await createCompany(recruiter._id);
    const res = await request(app)
      .post("/api/v1/job/post")
      .set("Authorization", bearer(recruiter._id))
      .send(jobPayload(company._id));

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    const job = await Job.findOne({ title: "Senior Node.js Engineer" });
    expect(job).toBeTruthy();
    expect(String(job.created_by)).toBe(String(recruiter._id));
  });

  test("POST /api/v1/job/post rejects invalid input for a recruiter", async () => {
    const recruiter = await createUser({
      email: "recruiter2@role.test",
      roles: { jobSeeker: false, recruiter: true },
    });
    const res = await request(app)
      .post("/api/v1/job/post")
      .set("Authorization", bearer(recruiter._id))
      .send({ title: "Incomplete" });
    expect(res.status).toBe(400);
  });

  test("admin job-source and job-group routes reject non-admins", async () => {
    const seeker = await createUser({ email: "notadmin@role.test" });
    const sources = await request(app)
      .get("/api/v1/admin/job-sources")
      .set("Authorization", bearer(seeker._id));
    expect(sources.status).toBe(403);

    const groups = await request(app)
      .get("/api/v1/admin/job-groups")
      .set("Authorization", bearer(seeker._id));
    expect(groups.status).toBe(403);
  });

  test("an admin can list job sources", async () => {
    const admin = await createUser({
      email: "admin@role.test",
      roles: { jobSeeker: true, recruiter: false, admin: true },
    });
    const res = await request(app)
      .get("/api/v1/admin/job-sources")
      .set("Authorization", bearer(admin._id));
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data.sources)).toBe(true);
  });
});
