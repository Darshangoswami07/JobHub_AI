/**
 * Express application factory (no listener, no database connection).
 *
 * `index.js` uses this for production; the API tests use it with Supertest.
 * Keeping the middleware/route mounting in one place means tests exercise the
 * real routing stack rather than a copy of it.
 */
import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";
import session from "express-session";
import swaggerUi from "swagger-ui-express";

import buildOpenApiSpec from "./docs/openapi.js";

import passport, { initPassport } from "./config/passport.js";
import { getAllowedOrigins } from "./config/runtimeUrls.js";

import userRoutes from "./routes/user.route.js";
import companyRoutes from "./routes/company.route.js";
import jobRoutes from "./routes/job.route.js";
import applicationRoutes from "./routes/application.route.js";
import savedJobRoutes from "./routes/savedJob.route.js";
import oauthRoutes from "./routes/oauth.routes.js";

import resumeRoutes from "./routes_new/resume.routes.js";
import coverLetterRoutes from "./routes_new/coverLetter.routes.js";
import interviewRoutes from "./routes_new/interview.routes.js";
import salaryRoutes from "./routes_new/salary.routes.js";
import roadmapRoutes from "./routes_new/roadmap.routes.js";
import resumeCheckRoutes from "./routes_new/resumeCheck.routes.js";
import blogRoutes from "./routes_new/blog.routes.js";
import questionRoutes from "./routes_new/question.routes.js";
import careerGuideRoutes from "./routes_new/careerGuide.routes.js";
import resumeTemplateRoutes from "./routes_new/resumeTemplate.routes.js";
import contactRoutes from "./routes_new/contact.routes.js";
import supportTicketRoutes from "./routes_new/supportTicket.routes.js";
import subscriptionRoutes from "./routes_new/subscription.routes.js";
import notificationRoutes from "./routes_new/notification.routes.js";
import chatRoutes from "./routes_new/chat.routes.js";
import socialRoutes from "./routes_new/social.routes.js";
import companyAggregatorRoutes from "./routes_new/companyAggregator.routes.js";
import jobAggregationRoutes from "./routes_new/jobAggregation.routes.js";
import adminJobSourceRoutes from "./routes_new/adminJobSource.routes.js";
import adminJobGroupRoutes from "./routes_new/adminJobGroup.routes.js";
import adminAuditRoutes from "./routes_new/adminAudit.routes.js";
import recommendationRoutes from "./routes_new/recommendation.routes.js";
import adminRecoRoutes from "./routes_new/adminReco.routes.js";
import { clientRouter as analyticsClientRoutes, adminRouter as adminAnalyticsRoutes } from "./routes_new/analytics.routes.js";

initPassport();

export function createApp() {
  const app = express();
  app.set("trust proxy", 1);

  const allowedOrigins = getAllowedOrigins();
  const corsOptions = {
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      console.log("Blocked by CORS:", origin);
      callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  };

  app.use(cors(corsOptions));
  app.options("*", cors(corsOptions));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(cookieParser());

  app.use(
    session({
      secret: process.env.SESSION_SECRET || "job-portal-secret",
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "none",
        secure: true,
        maxAge: 24 * 60 * 60 * 1000,
      },
    })
  );

  app.use(passport.initialize());
  app.use(passport.session());

  app.use("/api/v1/user", userRoutes);
  app.use("/api/v1/user", oauthRoutes);
  app.use("/api/v1/company", companyRoutes);
  app.use("/api/v1/job", jobRoutes);
  app.use("/api/v1/application", applicationRoutes);
  app.use("/api/v1/saved-jobs", savedJobRoutes);

  app.use("/api/v1/resumes", resumeRoutes);
  app.use("/api/v1/cover-letters", coverLetterRoutes);
  app.use("/api/v1/interviews", interviewRoutes);
  app.use("/api/v1/salaries", salaryRoutes);
  app.use("/api/v1/roadmaps", roadmapRoutes);
  app.use("/api/v1/resume-check", resumeCheckRoutes);
  app.use("/api/v1/blogs", blogRoutes);
  app.use("/api/v1/questions", questionRoutes);
  app.use("/api/v1/career-guides", careerGuideRoutes);
  app.use("/api/v1/resume-templates", resumeTemplateRoutes);
  app.use("/api/v1/contact", contactRoutes);
  app.use("/api/v1/support-tickets", supportTicketRoutes);
  app.use("/api/v1/subscriptions", subscriptionRoutes);
  app.use("/api/v1/notifications", notificationRoutes);
  app.use("/api/v1/chat", chatRoutes);
  app.use("/api/v1/company-profiles", companyAggregatorRoutes);
  app.use("/api/v1/jobs", jobAggregationRoutes);
  app.use("/api/v1/admin/job-sources", adminJobSourceRoutes);
  app.use("/api/v1/admin/job-groups", adminJobGroupRoutes);
  app.use("/api/v1/admin/audit", adminAuditRoutes);
  app.use("/api/v1/recommendations", recommendationRoutes);
  app.use("/api/v1/admin/reco-metrics", adminRecoRoutes);
  app.use("/api/v1/analytics", analyticsClientRoutes);
  app.use("/api/v1/admin/analytics", adminAnalyticsRoutes);
  app.use("/api/v1/social", socialRoutes);

  // OpenAPI UI: every /api/v1 route is discovered from the router above.
  const openApiSpec = buildOpenApiSpec(app);
  app.set("openApiSpec", openApiSpec);
  app.get("/api-docs.json", (_req, res) => res.json(openApiSpec));
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.get("/", (_req, res) => {
    res.send("API is running 🚀");
  });

  return app;
}

export default createApp;
