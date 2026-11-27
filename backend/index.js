import dotenv from "dotenv";
dotenv.config();

import http from "http";

import createApp from "./app.js";
import connectDB from "./config/database.js";
import { initChatSocket } from "./socket/index.js";
import { bootstrapAiProvider } from "./services/jobs/aiProvider.js";
import { aggregateCompanies } from "./services/companyAggregator.js";
import { seedSubscriptionPlans } from "./seed/subscriptionPlans.js";
import { seedFeedPosts } from "./seed/feedPosts.js";
// Sample job seeding is no longer run on boot. It fabricated listings against
// real company names, which conflicts with the "real job data only" direction.
// Use `npm run seed:dev` (scripts/seed-dev-jobs.js) for local development only.

const app = createApp();

const PORT = process.env.PORT || 8000;

connectDB()
  .then(() => {
    const server = http.createServer(app);
    initChatSocket(server);
    server.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(`❌ Error: Port ${PORT} is already in use by another process.`);
        process.exit(1);
      } else {
        console.error("❌ Server error:", err);
      }
    });
    server.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
    });

    // Phase 9: register the real LLM match provider IF the feature flag is on
    // AND the provider is fully configured. Missing config → deterministic-only.
    // Never fails startup.
    try {
      const ai = bootstrapAiProvider();
      console.log(
        `AI recommendations: feature=${ai.featureEnabled} provider=${ai.providerName} configured=${ai.providerConfigured}`
      );
    } catch (err) {
      console.error("AI provider bootstrap failed (deterministic-only):", err.message);
    }

    // Ensure subscription plans exist so the Pricing page + subscribe flow work.
    // Idempotent (upsert by slug); never blocks startup.
    seedSubscriptionPlans();

    // Ensure the Feed has editorial content so it is never an empty page.
    // Idempotent (skips when the editorial posts already exist).
    seedFeedPosts();

    // Refresh derived company profiles in the background — never block startup.
    aggregateCompanies()
      .then((syncResult) =>
        console.log(`Company profiles aggregated: ${syncResult?.count || 0}`)
      )
      .catch((err) => console.error("Company aggregation failed:", err.message));

    // Search reads the JobGroup collection. If it is empty but recruiter jobs
    // exist, the grouped search would show nothing — bootstrap the internal
    // source once, in the background (internal only: no external HTTP). Idempotent.
    (async () => {
      try {
        const { Job } = await import("./models/job.model.js");
        const { JobGroup } = await import("./models_new/JobGroup.js");
        const [jobs, groups] = await Promise.all([
          Job.estimatedDocumentCount(),
          JobGroup.estimatedDocumentCount(),
        ]);
        if (jobs > 0 && groups === 0) {
          console.log(`Bootstrapping job groups from ${jobs} existing jobs…`);
          const { runSourceSync } = await import("./services/jobs/sync.js");
          const r = await runSourceSync("internal");
          console.log(`Job group bootstrap: ${JSON.stringify(r?.counts || r)}`);
        }
      } catch (err) {
        console.error("Job group bootstrap failed:", err.message);
      }
    })();

    // Job-sync scheduler. OFF by default: run the dedicated `npm run worker`
    // process instead. This fallback is only for a single-instance deploy that
    // cannot afford a separate worker — the advisory lock keeps it safe.
    if (process.env.RUN_SYNC_WORKER === "true") {
      import("./services/jobs/scheduler.js")
        .then(({ startScheduler, stopScheduler }) => {
          startScheduler();
          process.on("SIGTERM", () => stopScheduler());
          process.on("SIGINT", () => stopScheduler());
        })
        .catch((err) => console.error("Scheduler failed to start:", err.message));
    }
  })
  .catch((err) => {
    console.error("❌ Database connection failed:", err);
  });
