import request from "supertest";

import { createApp } from "../../app.js";
import { ResumeAnalysis } from "../../models_new/ResumeAnalysis.js";
import {
  connectApiDb,
  clearApiDb,
  disconnectApiDb,
  createUser,
  bearer,
  validResumeText,
} from "./helpers.js";

const app = createApp();

beforeAll(connectApiDb);
afterEach(clearApiDb);
afterAll(disconnectApiDb);

function upload(buffer, filename, contentType, userId, fields = {}) {
  const req = request(app)
    .post("/api/v1/resume-check/analyze")
    .set("Authorization", bearer(userId))
    .attach("file", buffer, { filename, contentType });
  for (const [key, value] of Object.entries(fields)) req.field(key, value);
  return req;
}

describe("resume / ATS endpoints", () => {
  test("POST /api/v1/resume-check/analyze requires authentication", async () => {
    const res = await request(app)
      .post("/api/v1/resume-check/analyze")
      .attach("file", Buffer.from(validResumeText), {
        filename: "resume.txt",
        contentType: "text/plain",
      });
    expect(res.status).toBe(401);
  });

  test("analyses a valid TXT resume and persists the scores", async () => {
    const user = await createUser();
    const res = await upload(
      Buffer.from(validResumeText),
      "resume.txt",
      "text/plain",
      user._id,
      { jobDescription: "Looking for React, TypeScript and Node.js experience" }
    );

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.analysis.atsScore).toBeGreaterThanOrEqual(10);
    expect(res.body.analysis.atsScore).toBeLessThanOrEqual(100);
    expect(res.body.analysis.overallScore).toBeLessThanOrEqual(100);
    expect(res.body.analysis.jobDescriptionMatch.jdProvided).toBe(true);
    expect(res.body.analysis.extractedText).toContain("Jane Doe");

    const saved = await ResumeAnalysis.findOne({ user: user._id });
    expect(saved).toBeTruthy();
    expect(saved.fileType).toBe("txt");
  });

  test("rejects an unsupported file type", async () => {
    const user = await createUser();
    const res = await upload(Buffer.from("x"), "resume.exe", "application/octet-stream", user._id);
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await ResumeAnalysis.countDocuments({})).toBe(0);
  });

  test("rejects a file with too little extractable text", async () => {
    const user = await createUser();
    const res = await upload(Buffer.from("too short"), "resume.txt", "text/plain", user._id);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/not extract enough text/i);
  });

  test("GET /api/v1/resume-check lists only the caller's analyses with pagination", async () => {
    const user = await createUser({ email: "owner@example.com" });
    const other = await createUser({ email: "other@example.com" });
    await ResumeAnalysis.create([
      { user: user._id, originalFilename: "a.txt" },
      { user: user._id, originalFilename: "b.txt" },
      { user: other._id, originalFilename: "secret.txt" },
    ]);

    const res = await request(app)
      .get("/api/v1/resume-check")
      .query({ page: 1, limit: 1 })
      .set("Authorization", bearer(user._id));

    expect(res.status).toBe(200);
    expect(res.body.analyses).toHaveLength(1);
    expect(res.body.pagination).toMatchObject({ page: 1, limit: 1, total: 2 });
    expect(res.body.analyses[0].originalFilename).not.toBe("secret.txt");
  });

  test("GET /api/v1/resume-check/:id returns the caller's analysis", async () => {
    const user = await createUser();
    const analysis = await ResumeAnalysis.create({ user: user._id, atsScore: 72 });
    const res = await request(app)
      .get(`/api/v1/resume-check/${analysis._id}`)
      .set("Authorization", bearer(user._id));
    expect(res.status).toBe(200);
    expect(res.body.analysis.atsScore).toBe(72);
  });

  test("GET /api/v1/resume-check/:id hides another user's analysis", async () => {
    const owner = await createUser({ email: "a@example.com" });
    const other = await createUser({ email: "b@example.com" });
    const analysis = await ResumeAnalysis.create({ user: owner._id });
    const res = await request(app)
      .get(`/api/v1/resume-check/${analysis._id}`)
      .set("Authorization", bearer(other._id));
    expect(res.status).toBe(404);
  });
});
