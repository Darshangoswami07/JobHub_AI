/**
 * Measure API response time; no numbers are assumed.
 *
 *   npm run metrics:latency                             # in-process, in-memory Mongo
 *   BASE_URL=https://... npm run metrics:latency        # against a deployed API
 *
 * Optional: LATENCY_PATH, LATENCY_REQUESTS (default 20).
 */
import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import request from "supertest";
import { MongoMemoryServer } from "mongodb-memory-server";
import createApp from "../app.js";

const BASE_URL = process.env.BASE_URL;
const apiPath = process.env.LATENCY_PATH || "/api/v1/job/get";
const count = Math.max(5, Number(process.env.LATENCY_REQUESTS) || 20);
const times = [];
let mongod;

const percentile = (p) => {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length))];
};

try {
  let app;
  if (BASE_URL) {
    app = null;
    await fetch(`${BASE_URL}${apiPath}`); // warm-up
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri(), { dbName: "latency_probe" });
    app = createApp();
    await request(app).get(apiPath); // warm-up
  }

  for (let i = 0; i < count; i += 1) {
    const start = performance.now();
    if (BASE_URL) {
      const res = await fetch(`${BASE_URL}${apiPath}`);
      if (!res.ok) throw new Error(`HTTP ${res.status} from ${apiPath}`);
      await res.arrayBuffer();
    } else {
      const res = await request(app).get(apiPath);
      if (res.status !== 200) throw new Error(`HTTP ${res.status} from ${apiPath}`);
    }
    times.push(Math.round((performance.now() - start) * 100) / 100);
  }

  console.log(
    JSON.stringify(
      {
        target: BASE_URL || "in-process app + in-memory MongoDB",
        path: apiPath,
        requests: count,
        minMs: Math.min(...times),
        medianMs: percentile(50),
        p95Ms: percentile(95),
        maxMs: Math.max(...times),
      },
      null,
      2
    )
  );
} catch (err) {
  console.error("latency measurement failed:", err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect().catch(() => {});
  if (mongod) await mongod.stop();
}
