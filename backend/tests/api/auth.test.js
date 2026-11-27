import request from "supertest";
import bcrypt from "bcryptjs";

import { createApp } from "../../app.js";
import { User } from "../../models/user.model.js";
import {
  connectApiDb,
  clearApiDb,
  disconnectApiDb,
  createUser,
  bearer,
} from "./helpers.js";

const app = createApp();

beforeAll(connectApiDb);
afterEach(clearApiDb);
afterAll(disconnectApiDb);

describe("auth: register", () => {
  test("registers a user and stores a bcrypt hash, not the plain password", async () => {
    const res = await request(app).post("/api/v1/user/register").send({
      fullname: "New Seeker",
      email: "seeker@example.com",
      phoneNumber: 9999999999,
      password: "Secret123!",
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const user = await User.findOne({ email: "seeker@example.com" });
    expect(user).toBeTruthy();
    expect(user.password).not.toBe("Secret123!");
    expect(await bcrypt.compare("Secret123!", user.password)).toBe(true);
    expect(user.roles.jobSeeker).toBe(false); // role is enabled later in the profile flow
  });

  test("rejects registration with missing required fields", async () => {
    const res = await request(app)
      .post("/api/v1/user/register")
      .send({ email: "incomplete@example.com" });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(await User.countDocuments({})).toBe(0);
  });

  test("rejects a duplicate email", async () => {
    await createUser({ email: "duplicate@example.com" });
    const res = await request(app).post("/api/v1/user/register").send({
      fullname: "Duplicate",
      email: "duplicate@example.com",
      password: "Secret123!",
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/already exists/i);
    expect(await User.countDocuments({})).toBe(1);
  });
});

describe("auth: login and JWT", () => {
  test("logs in, sets an httpOnly cookie and returns a usable token", async () => {
    await createUser({ email: "login@example.com", password: "Password123!" });

    const res = await request(app).post("/api/v1/user/login").send({
      email: "login@example.com",
      password: "Password123!",
    });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).not.toHaveProperty("password");
    const cookie = res.headers["set-cookie"].find((c) => c.startsWith("token="));
    expect(cookie).toMatch(/HttpOnly/i);
  });

  test("rejects a wrong password", async () => {
    await createUser({ email: "login@example.com", password: "Password123!" });
    const res = await request(app).post("/api/v1/user/login").send({
      email: "login@example.com",
      password: "WrongPassword!",
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/incorrect password/i);
  });

  test("rejects missing login input", async () => {
    const res = await request(app).post("/api/v1/user/login").send({ email: "x@y.com" });
    expect(res.status).toBe(400);
  });

  test("blocks a protected route without a token and accepts a Bearer token", async () => {
    const user = await createUser({ email: "bearer@example.com" });

    const unauth = await request(app).get("/api/v1/user/profile");
    expect(unauth.status).toBe(401);
    expect(unauth.body.success).toBe(false);

    const ok = await request(app)
      .get("/api/v1/user/profile")
      .set("Authorization", bearer(user._id));
    expect(ok.status).toBe(200);
    expect(ok.body.user.email).toBe("bearer@example.com");
  });
});
