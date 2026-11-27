import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";

import { User } from "../../models/user.model.js";
import { Company } from "../../models/company.model.js";

let ownServer;

export async function connectApiDb() {
  let uri = process.env.MONGO_TEST_URI;
  if (!uri) {
    ownServer = await MongoMemoryServer.create();
    uri = ownServer.getUri();
  }
  await mongoose.connect(uri, {
    dbName: `api_${process.pid}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  });
}

export async function clearApiDb() {
  const { collections } = mongoose.connection;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
}

export async function disconnectApiDb() {
  await mongoose.disconnect();
  if (ownServer) await ownServer.stop();
}

export async function createUser({
  fullname = "Test User",
  email = "user@example.com",
  password = "Password123!",
  roles = { jobSeeker: true, recruiter: false },
  ...extra
} = {}) {
  return User.create({
    fullname,
    email,
    phoneNumber: 9876543210,
    password: await bcrypt.hash(password, 10),
    roles,
    currentRole: roles.recruiter ? "recruiter" : "jobSeeker",
    profileCompleted: true,
    ...extra,
  });
}

export function tokenFor(userId) {
  return jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: "7d",
  });
}

export function bearer(userId) {
  return `Bearer ${tokenFor(userId)}`;
}

export async function createCompany(createdBy) {
  return Company.create({
    name: "Acme Corp",
    location: "Bangalore",
    industry: "Technology",
    size: "100-500",
    userId: createdBy,
    description: "A test company",
  });
}

export const validResumeText = [
  "Jane Doe",
  "jane.doe@example.com",
  "+91 98765 43210",
  "SUMMARY",
  "Full-stack engineer with 6 years of experience building React and Node.js products.",
  "SKILLS",
  "React, TypeScript, Node.js, MongoDB, Docker, AWS, REST APIs, GraphQL, Jest",
  "EXPERIENCE",
  "Senior Engineer Jan 2020 - present Acme Corp",
  "Led a team to improve performance by 40% and delivered scalable REST APIs.",
  "EDUCATION",
  "Bachelor of Technology, University of Delhi, 2019, GPA 8.5",
  "PROJECTS",
  "JobHub - built with React, Node.js and MongoDB.",
  "CERTIFICATIONS",
  "AWS Certified Developer",
].join("\n");
