# Code0 Usage Log — FeedbackLens

This document tracks how the **Code0 (CodeZero)** VS Code extension (`frigga.code0`) was used during the development of FeedbackLens (Phase 1 MVP), including generated plans, runner issues encountered, independent code reviews, and manual verification results.

---

## Activity 1 — Phase 1, Step 2: Express Backend Foundation
* **Date:** December 2026
* **Task:** Initialize the Express backend inside `server/` (`package.json`, `src/config/db.js`, `src/middlewares/errorMiddleware.js`, `src/app.js`, and `server.js`).
* **Tool / Workflow:** Code0 plan runner with Copilot provider.
* **What Happened:** After approving the plan, clicking **Run all** briefly unhighlighted with an empty **CodeZero** Output panel. After retrying, Code0 generated the requested backend foundation files strictly inside `server/`.
* **Independent Review & Verification:**
  * Confirmed CommonJS setup, `bcryptjs` dependency (not native `bcrypt`), and scripts (`start`, `dev`).
  * Audited `errorMiddleware.js` (`notFound` + `errorHandler` returning `{ success: false, message }` with `stack` gated to `NODE_ENV === "development"`).
  * Audited `app.js` middleware order (`cors` with `CLIENT_URL` fallback `http://localhost:5173`, `express.json()`, `GET /api/health`, `notFound`, `errorHandler`).
  * Confirmed `db.js` connects via `process.env.MONGO_URI` and exits on failure; `server.js` loads `dotenv`, waits for `connectDB()`, and listens on port `5000`.
  * Live check via `npm run dev`: connected to MongoDB Atlas (`feedbacklens` database) on port `5000`.
  * Verified `GET http://localhost:5000/api/health` returned `200 OK` (`{ "success": true, "message": "FeedbackLens API is running" }`).
  * Verified `GET http://localhost:5000/api/does-not-exist` returned `404` with consistent JSON error shape and development stack trace.
* **Status:** Completed & Verified.

---

## Activity 2 — Phase 1, Step 3: User Model & JWT Authentication APIs
* **Date:** December 2026
* **Task:** Implement user authentication strictly inside `server/` (`User.js`, `authMiddleware.js`, `authController.js`, `authRoutes.js`, and mounting `/api/auth` in `app.js`).
* **Tool / Workflow:** Code0 plan generation (`C:\Users\hp\.code0\plans\feedbacklens-phase1-step3-auth.md`) followed by approval and execution.
* **What Happened:** Code0 generated all four new auth files, mounted `/api/auth` in `server/src/app.js` before `notFound`, and kept `client/` untouched.
* **Independent Review & Verification:**
  * Audited `User.js`: `name`, unique/lowercase/trimmed `email`, `password` (`minlength: 6`, `select: false`), `timestamps: true`, `pre("save")` `bcryptjs` hashing guarded by `this.isModified("password")`, and `matchPassword`.
  * Audited `authMiddleware.js`: `protect` parses `Authorization: Bearer <token>`, verifies with `JWT_SECRET`, loads user without `password`, attaches `req.user`, and returns `401` on missing/invalid/expired tokens.
  * Audited `authController.js`: `registerUser` (`201`, duplicate `409`, short/missing input `400`), `loginUser` (`200`, generic `401` on invalid credentials), `getMe` (`200`). Confirmed no password leaks in JSON responses.
  * Audited `authRoutes.js` and `app.js`: `/me` guarded by `protect`; `/api/auth` mounted after `express.json()` and before `notFound`.
  * Verified all endpoints in Postman (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`) including `201`, `409`, `400`, `401`, and `200` flows.
* **Status:** Completed & Verified.

---

## Activity 3 — Phase 1, Step 4: FeedbackTarget Model & Protected Management APIs
* **Date:** December 2026
* **Task:** Implement owner-scoped `FeedbackTarget` model and protected CRUD/status routes inside `server/` (`FeedbackTarget.js`, `feedbackTargetController.js`, `feedbackTargetRoutes.js`, and mounting `/api/targets` in `app.js`), without physical deletion or `Feedback` models.
* **Tool / Workflow:** Code0 revised plan approval and execution (with `client/` and `Feedback` models kept out of scope).
* **What Happened:** Code0 generated `FeedbackTarget.js`, `feedbackTargetController.js`, and `feedbackTargetRoutes.js`, and mounted `/api/targets` in `server/src/app.js` after `/api/auth` and before `notFound`.
* **Design & Independent Review:**
  * **Slug generation & collision handling:** `createUniqueSlug` generates a base slug with `slugify(name, { lower: true, strict: true })`, checks existing records, appends a random hex suffix on collisions, and `createTarget` catches MongoDB `11000` duplicate-key errors inside a bounded retry loop (returning `409` if retries are exhausted).
  * **Immutable slugs:** Slugs are generated only at creation time and excluded from `EDITABLE_FIELDS` (`name`, `type`, `category`, `description`) and `updateTargetStatus`, protecting existing `/feedback/:slug` links across renames.
  * **Ownership & validation:** All routes enforce `protect`; invalid ObjectIds return `400`; individual lookups and updates scope queries by both `_id` and `owner: req.user._id` (returning `404` for missing or non-owned targets).
  * **Soft deactivation:** `PATCH /api/targets/:targetId/status` validates boolean `isActive` and updates only that field; no permanent delete endpoint is exposed in Phase 1.
* **Verification:**
  * Ran `node --check` on `src/models/FeedbackTarget.js`, `src/controllers/feedbackTargetController.js`, `src/routes/feedbackTargetRoutes.js`, and `src/app.js`.
  * Verified in Postman: `POST /api/targets` (`201` + collision suffix), validation errors (`400`), `GET /api/targets` (`200` owner-scoped), `GET /api/targets/:targetId` (`200` / `400` invalid ID), `PATCH /api/targets/:targetId` (immutable `slug`, `400` on disallowed fields), `PATCH /api/targets/:targetId/status` (`isActive` toggle), cross-user isolation, missing-auth `401`, and no physical `DELETE`.
* **Status:** Completed & Verified.