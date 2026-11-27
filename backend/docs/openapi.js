/**
 * Runtime OpenAPI generator.
 *
 * swagger-jsdoc supplies the reusable base definition (docs/swagger.js).
 * The `/api/v1/**` paths are discovered from the mounted Express routers so
 * every route in app.js appears in /api-docs without a hand-maintained list.
 */
import path from "path";
import { fileURLToPath } from "url";
import swaggerJsdoc from "swagger-jsdoc";

const here = path.dirname(fileURLToPath(import.meta.url));
const AUTH_NAMES = new Set(["isAuthenticated", "requireRole", "canModerate"]);

const joinPath = (prefix, suffix) => {
  if (!prefix) return suffix || "/";
  if (!suffix || suffix === "/") return prefix;
  return `${prefix.replace(/\/+$/, "")}/${suffix.replace(/^\/+/, "")}`;
};

function routerMountPath(layer) {
  let p = String(layer.regexp?.source || "")
    .replace(/^\^/, "")
    .replace(/\\\/\?\(\?=\\\/\|\$\)$/, "")
    .replace(/\\\//g, "/")
    .replace(/\$$/, "");
  if (!p.startsWith("/")) p = `/${p}`;
  return p === "/" ? "" : p.replace(/\/+$/, "");
}

const KEY_REQUESTS = {
  "post /api/v1/job/post": {
    title: "Senior Node.js Engineer",
    description: "Own backend services and APIs",
    location: "Bangalore",
    jobType: "Full-time",
    workType: "Remote",
    salary: 3000000,
    position: 2,
    companyId: "665f1a2b3c4d5e6f7a8b9c0d",
  },
  "post /api/v1/cover-letters/generate": {
    jobTitle: "Frontend Engineer",
    companyName: "Acme Corp",
    yourName: "Jane Doe",
    skills: ["React", "TypeScript"],
    experienceLevel: "mid",
    tone: "professional",
  },
  "post /api/v1/interviews/start": { category: "frontend", difficulty: "medium", questionCount: 5 },
  "post /api/v1/resumes": { title: "My Resume", template: "modern", content: {} },
  "post /api/v1/contact": {
    name: "Jane Doe",
    email: "jane@example.com",
    subject: "Question",
    message: "How do I verify a company?",
  },
};

const REGISTER_RESPONSE = { message: "Account created successfully", success: true };
const LOGIN_RESPONSE = {
  message: "Welcome back Jane Doe",
  success: true,
  user: {
    _id: "665f1a2b3c4d5e6f7a8b9c0d",
    fullname: "Jane Doe",
    email: "jane@example.com",
    roles: { jobSeeker: true, recruiter: false, admin: false },
  },
  token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
};
const SEARCH_RESPONSE = {
  success: true,
  jobs: [{
    _id: "665f1a2b3c4d5e6f7a8b9c0e",
    title: "Senior Frontend Engineer",
    company: { name: "Acme Corp", logo: "", domain: "" },
    location: "Bangalore",
    remoteType: "remote",
    skills: ["React", "TypeScript"],
    sourceCount: 2,
  }],
  pagination: { page: 1, limit: 12, total: 128, totalPages: 11 },
  meta: { grouped: true, personalized: false, sort: "relevance" },
};
const ANALYSIS_RESPONSE = {
  success: true,
  analysis: {
    _id: "665f1a2b3c4d5e6f7a8b9c0f",
    atsScore: 78,
    overallScore: 74,
    keywordScore: 66,
    strengths: ["Contact information is complete"],
    weaknesses: ["Missing quantified achievements - add metrics and numbers"],
  },
};
const KEY_RESPONSES = {
  "post /api/v1/user/register": REGISTER_RESPONSE,
  "post /api/v1/user/login": LOGIN_RESPONSE,
  "get /api/v1/user/profile": LOGIN_RESPONSE,
  "get /api/v1/job/search": SEARCH_RESPONSE,
  "get /api/v1/job/get": SEARCH_RESPONSE,
  "post /api/v1/resume-check/analyze": ANALYSIS_RESPONSE,
  "get /api/v1/resume-check": ANALYSIS_RESPONSE,
};

function tagFor(p) {
  if (p.startsWith("/api/v1/admin") || p.includes("/admin/")) return "admin";
  if (p.startsWith("/api/v1/user") || p.includes("oauth")) return "auth";
  if (p.startsWith("/api/v1/resume-check")) return "resume-ats";
  if (p.startsWith("/api/v1/resumes") || p.startsWith("/api/v1/resume-templates")) return "resumes";
  if (p.startsWith("/api/v1/job") || p.startsWith("/api/v1/jobs") ||
      p.startsWith("/api/v1/saved-jobs") || p.startsWith("/api/v1/application") ||
      p.startsWith("/api/v1/company")) return "jobs";
  if (p.startsWith("/api/v1/social")) return "social";
  if (p.startsWith("/api/v1/interviews") || p.startsWith("/api/v1/cover-letters") ||
      p.startsWith("/api/v1/salaries") || p.startsWith("/api/v1/roadmaps") ||
      p.startsWith("/api/v1/blogs") || p.startsWith("/api/v1/questions") ||
      p.startsWith("/api/v1/career-guides")) return "career";
  if (p.startsWith("/api/v1/chat") || p.startsWith("/api/v1/company-profiles")) return "recruiting";
  return "other";
}

function makeOperation(fullPath, method, needsAuth) {
  const key = `${method} ${fullPath}`;
  const pathParams = [...fullPath.matchAll(/\{([^}]+)\}/g)].map((m) => m[1]);

  const responses = {
    200: {
      description: "Successful response (some mutations return 201 instead)",
      content: { "application/json": { schema: { type: "object" } } },
    },
    400: { description: "Invalid input", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" }, example: { success: false, message: "Invalid request" } } } },
    401: { description: "Not authenticated", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" }, example: { success: false, message: "User not authenticated, please login" } } } },
    403: { description: "Insufficient role", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" }, example: { success: false, message: "This action requires admin access" } } } },
    404: { description: "Not found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" }, example: { success: false, message: "Not found" } } } },
    500: { description: "Server error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
  };
  if (KEY_RESPONSES[key]) {
    responses["200"].content["application/json"].example = KEY_RESPONSES[key];
  }
  if (["post", "put", "patch"].includes(method)) {
    responses["201"] = { description: "Created", content: { "application/json": { schema: { type: "object" } } } };
  }

  const operation = {
    tags: [tagFor(fullPath)],
    summary: `${method.toUpperCase()} ${fullPath}`,
    description: needsAuth
      ? "Requires JWT via httpOnly cookie or Bearer header (role guard where applicable)."
      : "Public / optional-auth route.",
    security: needsAuth ? [{ bearerAuth: [] }, { cookieAuth: [] }] : [],
    parameters: pathParams.map((name) => ({
      name,
      in: "path",
      required: true,
      schema: { type: "string" },
      example: name === "id" || name.endsWith("Id") ? "665f1a2b3c4d5e6f7a8b9c0d" : "example",
    })),
    responses,
  };

  if (isMultipartRequest(key)) {
    operation.requestBody = {
      required: true,
      content: {
        "multipart/form-data": {
          schema: {
            type: "object",
            properties: {
              file: { type: "string", format: "binary", description: "PDF, DOCX, DOC or TXT, max 10MB" },
              jobDescription: { type: "string", description: "Optional job description text" },
            },
            required: ["file"],
          },
        },
      },
    };
  } else if (["post", "put", "patch"].includes(method)) {
    operation.requestBody = {
      content: {
        "application/json": {
          schema: { type: "object", additionalProperties: true },
          example: KEY_REQUESTS[key] || {},
        },
      },
    };
  }
  return operation;
}

function isMultipartRequest(key) {
  return key === "post /api/v1/resume-check/analyze" ||
    key === "post /api/v1/user/updateprofile" ||
    key.startsWith("post /api/v1/social/posts");
}

function discoverPaths(app) {
  const out = {};
  const seen = new Set();

  const walk = (stack, prefix, inheritedAuth) => {
    if (!Array.isArray(stack)) return;
    for (const layer of stack) {
      if (layer.route) {
        const routePath = layer.route.path;
        if (typeof routePath !== "string" || routePath.includes("*")) continue;
        const fullPath = joinPath(prefix, routePath);
        const names = (layer.route.stack || []).map((l) => l.handle?.name || "");
        const needsAuth = inheritedAuth || names.some((n) => AUTH_NAMES.has(n));
        for (const method of Object.keys(layer.route.methods || {})) {
          if (method === "_all" || !layer.route.methods[method]) continue;
          const key = `${method} ${fullPath}`;
          if (seen.has(key)) continue;
          seen.add(key);
          out[fullPath] ||= {};
          out[fullPath][method] = makeOperation(fullPath, method, needsAuth);
        }
      } else if (layer.handle?.stack) {
        const routerAuth = (layer.handle.stack || []).some(
          (l) => !l.route && AUTH_NAMES.has(l.handle?.name || "")
        );
        walk(layer.handle.stack, joinPath(prefix, routerMountPath(layer)), inheritedAuth || routerAuth);
      }
    }
  };

  walk(app._router?.stack || [], "", false);
  return out;
}

export function buildOpenApiSpec(app) {
  const spec = swaggerJsdoc({
    definition: {
      openapi: "3.0.3",
      info: {
        title: "JobHub AI API",
        version: "1.0.0",
        description:
          "MERN job portal API. Auth: login sets an httpOnly `token` cookie and returns a JWT; send the cookie or `Authorization: Bearer <token>`. Role-protected routes require recruiter/admin roles. Errors: `{ success: false, message }`.",
      },
      servers: [
        { url: "http://localhost:8000", description: "Local backend" },
        { url: "https://job-portal-backend-o9lb.onrender.com", description: "Render" },
      ],
      components: { securitySchemes: {}, schemas: {}, examples: {} },
      paths: {},
      tags: [],
    },
    apis: [path.join(here, "swagger.js")],
  });
  spec.paths = { ...(spec.paths || {}), ...discoverPaths(app) };
  spec.info.description += `\n\n${Object.values(spec.paths).reduce((n, p) => n + Object.keys(p).length, 0)} operations discovered from app.js.`;
  return spec;
}

export default buildOpenApiSpec;
