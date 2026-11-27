/**
 * Base OpenAPI definition consumed by swagger-jsdoc.
 * All /api/v1 paths are discovered at runtime from the Express router
 * (see docs/openapi.js) so the docs stay in sync with the real routes.
 *
 * @openapi
 * openapi: 3.0.3
 * info:
 *   title: JobHub AI API
 *   version: 1.0.0
 *   description: |
 *     MERN job portal API. Every `/api/v1/**` route below was discovered from
 *     the mounted Express routers in app.js.
 *
 *     ## Authentication
 *     - Sign in with `POST /api/v1/user/login`. The response sets an httpOnly
 *       `token` cookie (7 days) **and** returns the same JWT in the JSON body.
 *     - Send either the cookie or `Authorization: Bearer <token>`. The cookie
 *       is preferred by the browser app; Bearer is handy for scripts.
 *     - OAuth (Google/GitHub) redirects to the frontend with `?token=...`.
 *     - Role-protected routes additionally require `roles.recruiter` or
 *       `roles.admin` on the user document (`requireRole` middleware).
 *     - Anonymous-friendly routes are shown with `security: []`.
 *
 *     ## Validation / errors
 *     Query params are validated by `parseSearchParams`; failures return 400.
 *     Error payloads are `{ "success": false, "message": "..." }`.
 *   contact:
 *     name: JobHub AI
 * servers:
 *   - url: http://localhost:8000
 *     description: Local backend (npm start)
 *   - url: https://job-portal-backend-o9lb.onrender.com
 *     description: Deployed backend (Render)
 * tags:
 *   - name: auth
 *     description: Registration, login, logout, profile, OAuth
 *   - name: jobs
 *     description: Job listing, grouped search, filters, apply redirect
 *   - name: resume-ats
 *     description: Resume analysis and ATS scoring
 *   - name: resumes
 *     description: AI resume builder and versions
 *   - name: recruiting
 *     description: Applications, companies, chat
 *   - name: career
 *     description: Cover letters, interviews, salaries, roadmaps, content
 *   - name: social
 *     description: Feed, network, moderation
 *   - name: admin
 *     description: Admin-only source/group/audit/analytics operations
 *   - name: other
 *     description: Notifications, subscriptions, contact, support
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: JWT returned by POST /api/v1/user/login (expires in 7d).
 *     cookieAuth:
 *       type: apiKey
 *       in: cookie
 *       name: token
 *       description: httpOnly cookie set by POST /api/v1/user/login.
 *   schemas:
 *     ErrorResponse:
 *       type: object
 *       properties:
 *         success: { type: boolean, example: false }
 *         message: { type: string, example: "User not authenticated, please login" }
 *     Pagination:
 *       type: object
 *       properties:
 *         page: { type: integer, example: 1 }
 *         limit: { type: integer, example: 12 }
 *         total: { type: integer, example: 128 }
 *         totalPages: { type: integer, example: 11 }
 *   examples:
 *     RegisterRequest:
 *       value:
 *         fullname: Jane Doe
 *         email: jane@example.com
 *         phoneNumber: 9876543210
 *         password: Secret123!
 *     RegisterResponse:
 *       value:
 *         message: Account created successfully
 *         success: true
 *     LoginRequest:
 *       value:
 *         email: jane@example.com
 *         password: Secret123!
 *     LoginResponse:
 *       value:
 *         message: Welcome back Jane Doe
 *         success: true
 *         user:
 *           _id: 665f1a2b3c4d5e6f7a8b9c0d
 *           fullname: Jane Doe
 *           email: jane@example.com
 *           roles: { jobSeeker: true, recruiter: false, admin: false }
 *         token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *     JobSearchResponse:
 *       value:
 *         success: true
 *         jobs:
 *           - _id: 665f1a2b3c4d5e6f7a8b9c0e
 *             title: Senior Frontend Engineer
 *             company: { name: Acme Corp, logo: "", domain: "" }
 *             location: Bangalore
 *             remoteType: remote
 *             skills: [React, TypeScript]
 *             sourceCount: 2
 *         pagination: { page: 1, limit: 12, total: 128, totalPages: 11 }
 *         meta: { grouped: true, personalized: false, sort: relevance }
 *     ResumeAnalysisResponse:
 *       value:
 *         success: true
 *         analysis:
 *           _id: 665f1a2b3c4d5e6f7a8b9c0f
 *           atsScore: 78
 *           overallScore: 74
 *           keywordScore: 66
 *           strengths: [Contact information is complete]
 *           weaknesses: [Missing quantified achievements - add metrics and numbers]
 *     ErrorExample:
 *       value:
 *         success: false
 *         message: Only PDF, DOCX, DOC, and TXT files are supported.
 */

export {};
