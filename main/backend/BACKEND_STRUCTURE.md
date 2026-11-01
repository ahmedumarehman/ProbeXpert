# ProbXpert Backend Structure

## Overview

The backend is a Node.js + Express + MongoDB service responsible for:

- user authentication and authorization
- target management
- scan creation and tracking
- result ingestion from the Handler service
- result aggregation for the frontend dashboard
- serving backend APIs used by the React frontend

The backend root is:

- [main/backend](main/backend)

---

## High-level backend architecture

```text
Frontend (React)
   |
   v
Express API (main/backend)
   |
   +--> MongoDB (users, scans, targets, results)
   |
   +--> Python Handler (scan orchestration)
            |
            +--> SubDomains plugin
            +--> IP&DNS plugin
            +--> Application/ZAP plugin
            +--> OpenVAS plugin (optional; deferred and disabled by default)
```

---

## Backend folder tree

```text
main/backend/
├── .env
├── app.js
├── index.js
├── package.json
├── package-lock.json
├── Controllers/
│   ├── authController.js
│   ├── resultController.js
│   ├── scanController.js
│   ├── targetController.js
│   └── userController.js
├── Models/
│   ├── Log.js
│   ├── Result.js
│   ├── Scan.js
│   ├── Target.js
│   └── User.js
├── Routers/
│   ├── resultRouter.js
│   ├── scanRouter.js
│   ├── targetRouter.js
│   └── userRouter.js
├── public/
├── utils/
│   ├── apiFeatures.js
│   ├── appError.js
│   ├── catchAsync.js
│   └── email.js
└── views/
    └── email/
```

---

## Root files

### [main/backend/index.js](main/backend/index.js)

This is the backend entry point.

### Responsibilities

- loads environment variables from `.env`
- applies a `SlowBuffer` compatibility polyfill for newer Node.js versions
- connects to MongoDB using `DATABASE` or `MONGO_URI`
- starts the Express app on port `8000`
- handles:
  - uncaught exceptions
  - unhandled promise rejections
  - graceful shutdown on `SIGTERM`

### Notes

- This file is where DB startup issues usually surface.
- If MongoDB is misconfigured, the app may start but fail to function correctly.

---

### [main/backend/app.js](main/backend/app.js)

This is the Express application configuration layer.

### Responsibilities

- creates the Express app
- serves static files from `public/`
- enables the Pug view engine for email/template rendering
- configures middleware:
  - `cors`
  - `helmet`
  - `morgan`
  - `express.json`
  - `express.urlencoded`
  - `cookie-parser`
  - `express-mongo-sanitize`
  - `compression`
- mounts API routers:
  - `/api/v1/users`
  - `/api/v1/scans`
  - `/api/v1/results`
  - `/api/v1/targets`
- returns a JSON 404 response for unknown routes

### Middleware role

This file is the central HTTP request pipeline setup.

---

### [main/backend/package.json](main/backend/package.json)

Defines runtime dependencies and scripts.

### Important scripts

- `npm start` → runs `node index.js`
- `npm test` → currently mapped to `nodemon index.js`

### Main dependencies

- `express`
- `mongoose`
- `jsonwebtoken`
- `bcryptjs`
- `axios`
- `dotenv`
- `helmet`
- `cors`
- `cookie-parser`
- `compression`
- `morgan`
- `nodemailer`
- `pug`

---

## Controllers

Controllers contain the main request handling logic.

### [main/backend/Controllers/authController.js](main/backend/Controllers/authController.js)

Handles authentication, token creation, route protection, and password reset workflows.

### Main responsibilities

- sign JWT tokens
- send auth token back to client
- register new users
- log users in
- log users out
- protect authenticated routes
- restrict admin-only routes
- forgot/reset password flow
- captcha verification
- writes auth-related events to the `Log` collection

### Key exported functions

- `signup`
- `login`
- `logout`
- `protect`
- `restrictTo(...)`
- `forgotPassword`
- `resetPassword`
- `verifyCaptcha`

---

### [main/backend/Controllers/userController.js](main/backend/Controllers/userController.js)

Handles user profile retrieval and admin user listing.

### Main responsibilities

- get currently authenticated user from JWT
- fetch user document by decoded token ID
- list users with pagination for admin use

### Key exported functions

- `getuserbyId`
- `getAllUsers`

---

### [main/backend/Controllers/targetController.js](main/backend/Controllers/targetController.js)

Handles target CRUD and target enrichment from the latest scan.

### Main responsibilities

- return authenticated user's targets
- populate each target with latest scan metadata
- calculate per-target risk summaries:
  - network risk
  - application risk
  - DNS risk
  - IP reputation risk
  - overall risk
- create new targets if they do not already exist
- attach targets to users
- remove targets from a user

### Key exported functions

- `getTargets`
- `addTarget`
- `removeTarget`
- `addNewTarget` (used in scan initiation flow)

### Important behavior

When targets are returned, the backend enriches them using the latest scan and attached results. This makes the target list useful for dashboard summaries.

---

### [main/backend/Controllers/scanController.js](main/backend/Controllers/scanController.js)

This is the most important backend module for the scan lifecycle.

### Main responsibilities

- create scans
- prevent concurrent user scans
- enforce optional scan cooldowns
- auto-release stale scans
- initiate external scans by calling the Handler service
- receive final aggregated results from the Handler
- update scan progress
- return scan lists and detailed result slices
- cancel/stop scans

### Key exported functions

- `addScan`
- `postResults`
- `getScan`
- `getScans`
- `getScanApplicationSecurity`
- `getScanEndpointSecurity`
- `getScanIPReputation`
- `getScanDNSHealth`
- `getScanNetworkSecurity`
- `stopScan`

### Important logic inside this file

#### 1. Scan initiation

When a user starts a scan:

- backend validates auth and target
- checks for existing unfinished scans (`progress < 100`)
- checks optional cooldown via `SCAN_COOLDOWN_HOURS`
- creates a `Scan` document
- calls the Handler at `http://localhost:8001/api/start-scan`

#### 2. Progress refresh

The backend periodically asks the Handler for progress using:

- `POST /api/get-scan-progress`

The Handler returns progress values which are written back into MongoDB.

#### 3. Results ingestion

The Handler eventually posts scan results back to backend through:

- `POST /api/v1/scans/postResults`

This controller parses incoming result payloads and stores them across multiple MongoDB collections.

#### 4. Stale scan handling

The backend was updated so stale scans can be auto-cancelled using:

- `SCAN_STALE_MINUTES`

This helps prevent permanent lock states like “A scan is already in progress”.

#### 5. Manual scan stop

The backend now supports manually stopping a scan via:

- `DELETE /api/v1/scans/cancelScan/:scanId`

This marks a running scan as cancelled and releases the scan lock.

---

### [main/backend/Controllers/resultController.js](main/backend/Controllers/resultController.js)

Handles dashboard-oriented aggregate result access.

### Main responsibilities

- create an empty `Result` document shell when needed
- return dashboard stats such as:
  - total scanned IPs
  - vulnerability counts by severity
  - latest scan date
  - notifications placeholder data
  - current scan progress for the user

### Key exported functions

- `addResults`
- `getAllResults`

---

## Routers

Routers define the public API surface and connect URLs to controller methods.

### [main/backend/Routers/userRouter.js](main/backend/Routers/userRouter.js)

### Routes

- `POST /api/v1/users/register`
- `POST /api/v1/users/login`
- `GET /api/v1/users/logout`
- `POST /api/v1/users/forgotPassword`
- `PATCH /api/v1/users/resetPassword/:token`
- `GET /api/v1/users/me`
- `GET /api/v1/users/getAllUsers/:page`

### Purpose

Authentication and user-management routes.

---

### [main/backend/Routers/targetRouter.js](main/backend/Routers/targetRouter.js)

### Routes

- `GET /api/v1/targets/`
- `POST /api/v1/targets/`
- `DELETE /api/v1/targets/:targetId`

### Purpose

Manage domain/IP targets for the authenticated user.

---

### [main/backend/Routers/resultRouter.js](main/backend/Routers/resultRouter.js)

### Routes

- `GET /api/v1/results/dashboard`

### Purpose

Feeds aggregated dashboard data to the frontend.

---

### [main/backend/Routers/scanRouter.js](main/backend/Routers/scanRouter.js)

### Routes

- `POST /api/v1/scans/initiateScan`
- `GET /api/v1/scans/getScan/:scanId`
- `GET /api/v1/scans/getScans`
- `GET /api/v1/scans/getScan/:scanId/applicationSecurity`
- `GET /api/v1/scans/getScan/:scanId/endpointSecurity`
- `GET /api/v1/scans/getScan/:scanId/ipReputation`
- `GET /api/v1/scans/getScan/:scanId/dnsHealth`
- `GET /api/v1/scans/getScan/:scanId/networkSecurity`
- `POST /api/v1/scans/postResults`
- `DELETE /api/v1/scans/cancelScan/:scanId`

### Purpose

Full scan lifecycle management.

---

## Models

Models define the MongoDB collections and schemas.

### [main/backend/Models/User.js](main/backend/Models/User.js)

### Collection purpose

Stores user accounts and authentication state.

### Main fields

- `username`
- `email`
- `photo`
- `role`
- `targets[]`
- `password`
- `passwordConfirm`
- `passwordChangedAt`
- `passwordResetToken`
- `passwordResetExpires`
- `active`

### Special behavior

- hashes password before save
- tracks password change timestamp
- provides helper methods:
  - `correctPassword()`
  - `changedPasswordAfter()`
  - `createPasswordResetToken()`

---

### [main/backend/Models/Target.js](main/backend/Models/Target.js)

### Collection purpose

Stores unique scanable assets.

### Main fields

- `domainOrIP`

### Notes

- normalized to lowercase
- unique across the collection
- users reference targets from their own account document

---

### [main/backend/Models/Scan.js](main/backend/Models/Scan.js)

### Collection purpose

Tracks each scan execution.

### Main fields

- `user` → reference to `User`
- `scanType` → `Shallow | Deep | Individual`
- `target` → reference to `Target`
- `results` → reference to `Result`
- `progress` → number between `0` and `100`
- timestamps via `createdAt` and `updatedAt`

### Role in system

This is the central operational document for each scan.

---

### [main/backend/Models/Result.js](main/backend/Models/Result.js)

This file is the largest model file and defines the result storage graph.

### Main exported models

- `Result`
- `DnsResult`
- `DetailedReport`
- `AbuseIPDB`
- `StatData`
- `LineChart`
- `BarChart`
- `IpReputationResult`
- `Vulnerability`
- `IpVariable`
- `VulnerabilityVariable`
- `RiskFactor`
- `IpRiskTable`
- `ApplicationSecurity`
- `ApplicationAlerts`
- `ApplicationReports`

### Result domains represented

#### DNS health

Stores:

- domain
- DNS records (`A`, `AAAA`, `MX`, `NS`, `TXT`, etc.)
- DNS health status
- DNS risk factor

#### IP reputation

Stores:

- IP
- domain
- risk factor
- health status
- VirusTotal summary
- AbuseIPDB details
- stat/line/bar chart data

#### Endpoint/network security

Stores vulnerability records such as:

- CVEs
- CVSS
- affected software
- severity
- solution
- IP/port details
- timestamps

#### Network risk analytics

Stores:

- IP variables
- vulnerability variables
- risk factors
- IP risk table
- overall average risk factor
- total vulnerabilities
- average vulnerability time

#### Application security

Stores:

- domain risk summary
- application alerts
- parsed ZAP report structures
- report sites and instances

#### Main `Result` document

The top-level `Result` schema links all result categories together:

- `endpointSecurity[]`
- `applicationSecurity`
- `ipReputation[]`
- `dnsHealth[]`
- `networkSecurity`
- `subdomains[]`
- `createdAt`

### Design note

Instead of keeping everything in one giant embedded document, this backend spreads complex result types across multiple collections and references them from the main `Result` record.

---

### [main/backend/Models/Log.js](main/backend/Models/Log.js)

### Collection purpose

Stores system/auth-related log events.

### Typical use

Mainly used by the authentication layer for signup and auth event logging.

---

## Utility modules

### [main/backend/utils/catchAsync.js](main/backend/utils/catchAsync.js)

Wraps async route handlers to avoid repetitive try/catch blocks.

---

### [main/backend/utils/email.js](main/backend/utils/email.js)

Builds and sends emails, likely for password reset and account flows.

---

### [main/backend/utils/appError.js](main/backend/utils/appError.js)

Custom application error helper.

---

### [main/backend/utils/apiFeatures.js](main/backend/utils/apiFeatures.js)

General API query helper, typically used for filtering, sorting, pagination, or similar API features.

---

## Non-code folders

### [main/backend/public](main/backend/public)

Static file directory.

### Typical use

- public assets
- uploaded images
- files served directly by Express

---

### [main/backend/views](main/backend/views)

Pug template directory.

### Important subfolder

- [main/backend/views/email](main/backend/views/email)

### Typical use

- email templates
- possibly password-reset or notification messages

---

## Request flow example

### Example: start a scan

1. Frontend calls `POST /api/v1/scans/initiateScan`
2. `authController.protect` authenticates the user
3. `targetController.addNewTarget` ensures the target exists
4. `scanController.addScan`:
   - checks concurrent scan lock
   - checks cooldown
   - creates scan document
   - calls Handler `/api/start-scan`
5. Frontend polls scan progress
6. Handler eventually posts aggregated results to backend
7. Backend stores data in `Result` and related collections
8. Frontend reads results through scan/result endpoints

---

## Important backend configuration variables

Expected in [main/backend/.env](main/backend/.env):

- `NODE_ENV`
- `DATABASE` or `MONGO_URI`
- `DATABASE_PASSWORD`
- `JWT_SECRET`
- `JWT_EXPIRES_IN`
- `JWT_COOKIE_EXPIRES_IN`
- `CAPTCHA_KEY`
- `EMAIL_FROM`
- `EMAIL_USERNAME`
- `EMAIL_PASSWORD`
- `SMTP_HOST`
- `SMTP_PORT`
- `SCAN_COOLDOWN_HOURS`
- `SCAN_STALE_MINUTES`

---

## Backend strengths in current project

- modular Express structure
- clear separation of routes, controllers, and models
- strong scan-result domain modeling
- MongoDB references used for large result sets
- auth-protected APIs
- integration with external scan orchestrator

---

## Current backend limitations

- some controller files are large and combine multiple responsibilities
- error handling is inconsistent across modules
- some imports appear unused or legacy
- route naming is not fully REST-consistent
- result model file is very large and could be split into domain-specific model files
- no dedicated service layer; controllers hold most business logic

---

## Suggested future backend refactor

Recommended improvements:

1. split `scanController.js` into smaller service/controller modules
2. split `Result.js` into separate model files by domain
3. move Handler integration into a service layer
4. standardize error handling with `AppError`
5. normalize route naming conventions
6. add validation middleware for request payloads
7. add automated tests for scan lifecycle and result ingestion

---

## Output file

This document is stored at:

- [main/backend/BACKEND_STRUCTURE.md](main/backend/BACKEND_STRUCTURE.md)
