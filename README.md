# Sentinal360

Sentinal360 is a modular cybersecurity scanning platform for discovering and assessing risks across domains, infrastructure, IP/DNS, and web applications.

It combines:

- a React frontend dashboard
- a Node.js / Express backend API
- a Python Handler orchestration service
- multiple plugin services for different scan types
- optional Grafana dashboards

---

## Current project status

This repository has been partially stabilized for local development on Windows.

### Completed in this setup

- frontend, backend, handler, and plugin flow reviewed
- MongoDB connection setup documented and adapted for local/Atlas use
- startup automation added with PowerShell scripts
- scan flow hardened to reduce repeated 500 errors
- stuck scans cleanup workflow used
- 24-hour scan cooldown removed / made configurable
- Results page changed from broken Grafana dependency to native frontend rendering
- Results UI improved for readability on dark theme
- latest-scan navigation issues fixed so Results opens a valid scan

### Still not fully completed

- Grafana is not fully integrated into the startup flow
- OpenVAS is deferred from the active local workflow while its original Greenbone database is recovered
- some services may still fail to auto-start depending on local Python/Node environment
- production deployment, security hardening, and full QA are not done yet
- README files inside subfolders were not comprehensively rewritten

---

## Architecture

```text
Frontend (React, :3000)
        |
        v
Backend API (Node/Express, :8000)
        |
        v
Handler (Python/FastAPI, :8001)
   |          |          |
   v          v          v
SubDomains  IP&DNS   Application/ZAP
 :8002       :8004      :8005

OpenVAS (:8003) remains an optional plugin but is disabled from the active workflow.
```

### Responsibilities

- **Frontend**: dashboard, scan launch, result display
- **Backend**: auth, targets, scan persistence, APIs, result aggregation
- **Handler**: orchestrates plugins and reports scan progress/results
- **SubDomains plugin**: subdomain discovery
- **OpenVAS plugin**: optional network and vulnerability scanning; deferred and disabled by default
- **IP&DNS plugin**: DNS health and IP reputation checks
- **Application plugin**: application scanning using ZAP
- **Grafana**: optional dashboards, not required for current result viewing

---

## Repository structure

```text
ProbXpert/
├── README.md
├── start-all.ps1
├── stop-all.ps1
├── main/
│   ├── backend/
│   └── frontend/
└── Plugins/
    ├── Handler/
    ├── SubDomains/
    ├── OpenVas/
    ├── OpenVas_FP/
    ├── IP&DNS/
    └── Application/
```

---

## Default ports

| Service | Port |
|---|---:|
| Frontend | 3000 |
| Backend | 8000 |
| Handler | 8001 |
| SubDomains | 8002 |
| OpenVAS (deferred; not started by default) | 8003 |
| IP & DNS | 8004 |
| Application | 8005 |
| Grafana | 3030 |
| MongoDB | 27017 |

---

## Prerequisites

### Required

- Node.js and npm
- Python 3 and pip
- Docker Desktop
- MongoDB Atlas or local MongoDB

### Recommended

- WSL2 enabled for Docker-heavy containers
- at least 8 GB RAM
- more RAM if using OpenVAS

---

## Environment configuration

## Frontend

File:

- [main/frontend/.env](main/frontend/.env)

Typical values:

```env
REACT_APP_API_BASE=http://localhost:8000
REACT_APP_GRAFANA_BASE=http://localhost:3030
```

> Note: Grafana is no longer required for the current Results page.

## Backend

File:

- [main/backend/.env](main/backend/.env)

Example values:

```env
NODE_ENV=development
DATABASE=mongodb://127.0.0.1:27017/probxpert

# OR Atlas
# DATABASE=mongodb+srv://<username>:<password>@cluster.mongodb.net/probxpert?retryWrites=true&w=majority

DATABASE_PASSWORD=
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_IN=7
CAPTCHA_KEY=

# Optional email settings
EMAIL_FROM=no-reply@example.com
EMAIL_USERNAME=
EMAIL_PASSWORD=
SMTP_HOST=
SMTP_PORT=587

# Optional scan behavior
SCAN_COOLDOWN_HOURS=0
```

## Handler

File:

- [Plugins/Handler/.env](Plugins/Handler/.env)

Typical values:

```env
DEBUG_CHK=0
REMOTE_API_KEY=your-key
BASE_IP=127.0.0.1
REMOTE_IP=127.0.0.1
OPENVAS_ENABLED=false
```

Meaning:

- `BASE_IP`: how Handler reaches plugin containers
- `REMOTE_IP`: how Handler reaches backend APIs

---

## Install dependencies

## Frontend

```powershell
cd main/frontend
npm install
```

## Backend

```powershell
cd main/backend
npm install
```

## Handler

```powershell
cd Plugins/Handler
pip install -r requirements.txt
```

---

## How to run the project

## Recommended: use the startup script

From the project root:

```powershell
powershell -ExecutionPolicy Bypass -File .\start-all.ps1
```

This script:

- starts the active Docker Compose services for MongoDB, SubDomains, IP&DNS, and Application/ZAP
- starts Handler with OPENVAS_ENABLED=false
- opens separate PowerShell windows for Handler, Backend, and Frontend
- deliberately does not start or modify the existing OpenVAS container

Expected URLs:

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Handler docs: http://localhost:8001/docs

## Stop everything

```powershell
powershell -ExecutionPolicy Bypass -File .\stop-all.ps1
```

This stops:

- frontend / backend / handler listener processes
- plugin and MongoDB containers started by name

---

## Manual startup order

If the script does not work correctly on your machine, use this order.

### 1. Start MongoDB

Either:

- local MongoDB on port `27017`, or
- MongoDB Atlas using the backend `.env`

### 2. Start plugin containers

#### SubDomains

```powershell
cd Plugins/SubDomains
docker build -t probxpert-subdomains .
docker run -d -p 8002:8002 --name probxpert-subdomains probxpert-subdomains
```

#### IP & DNS

```powershell
cd Plugins/IP&DNS
docker build -t probxpert-ipdns .
docker run -d -p 8004:8004 --name probxpert-ipdns probxpert-ipdns
```

#### Application / ZAP

```powershell
cd Plugins/Application
docker build -t probxpert-application .
docker run -d -p 8005:8005 --name probxpert-application probxpert-application
```

#### OpenVAS (deferred)

OpenVAS source code and the existing Docker image/container are retained, but OpenVAS is disabled in the active local workflow because its original Greenbone database still needs recovery.

- The Compose file and startup scripts do not start OpenVAS.
- Handler skips OpenVAS scan initiation, progress polling, report export, and network-risk enrichment while `OPENVAS_ENABLED=false`.
- Do not remove the existing OpenVAS container or image if you intend to resume recovery later.
- After the original Greenbone service has been repaired and verified, set `OPENVAS_ENABLED=true` and deliberately reintroduce the service into the Compose/startup workflow.

### 3. Start Handler

```powershell
cd Plugins/Handler
python run.py
```

### 4. Start backend

```powershell
cd main/backend
npm start
```

### 5. Start frontend

```powershell
cd main/frontend
npm start
```

---

## Health checks

After startup, these should respond:

- Frontend: http://localhost:3000
- Backend: http://localhost:8000
- Handler: http://localhost:8001/docs
- SubDomains: http://localhost:8002
- IP&DNS: http://localhost:8004
- Application/ZAP: http://localhost:8005

---

## Main changes made in this setup

## Backend and scan flow

- improved resilience around scan progress and scan result handling
- cleaned up behavior around stuck scans
- removed the 24-hour scan block by making cooldown configurable
- ensured frontend can route to an actual latest scan result

## Results page

- removed hard dependency on Grafana for basic results viewing
- replaced the broken embedded dashboard flow with a native results view
- added summary cards for progress, risk, DNS, IP, subdomains, and alerts
- improved dark theme readability for tables and cards
- corrected some visible presentation issues such as status rendering and typography

## Local development workflow

- added [start-all.ps1](start-all.ps1)
- added [stop-all.ps1](stop-all.ps1)
- documented local ports and startup order

---

## What we did not complete yet

These items are still pending or only partially addressed:

- **Grafana setup**: not started automatically and not required for current Results page
- **Full production-ready deployment**: not configured
- **Complete environment validation on every machine**: not guaranteed
- **OpenVAS reliability on low-spec Windows setups**: not solved
- **Deep UI redesign across the whole product**: only key dashboard/results issues were improved
- **Comprehensive plugin-by-plugin validation**: not fully documented in this README

---

## Known issues

- `start-all.ps1` may open service windows successfully, but one or more services can still exit if the local environment is not configured correctly
- Handler depends on the local Python setup and package compatibility
- Backend depends on a valid MongoDB URI and installed npm packages
- OpenVAS can take a long time to initialize or fail on constrained machines
- some plugin containers may need internet access and Docker resource allocation changes

---

## Troubleshooting

## Backend does not start

Check:

- [main/backend/.env](main/backend/.env) exists
- MongoDB connection string is valid
- `npm install` finished successfully
- port `8000` is free

## Handler does not start

Check:

- Python is installed and available
- `pip install -r requirements.txt` completed in [Plugins/Handler](Plugins/Handler)
- `BASE_IP` and `REMOTE_IP` are correct in [Plugins/Handler/.env](Plugins/Handler/.env)
- port `8001` is free

## Frontend cannot connect

Check:

- backend is reachable on `http://localhost:8000`
- [main/frontend/.env](main/frontend/.env) points to the correct backend
- frontend was restarted after `.env` changes

## Results page shows no data

Check:

- the scan completed successfully
- backend stored the scan result
- Handler posted aggregated results back to backend
- you are opening a valid scan ID

## Plugins are not responding

Check:

- Docker Desktop is running
- the containers are actually up
- ports `8002`, `8004`, and `8005` are not blocked
- OpenVAS on `8003` is intentionally deferred and is not required for the active local workflow
- WSL2 / Docker resources are sufficient

---

## Suggested next work

Recommended remaining tasks:

1. fully validate Handler startup on your local Python environment
2. fully validate Backend startup on your local Node environment
3. add optional Grafana startup and provisioning
4. continue polishing the Results and Dashboard UI
5. clean debug output files under plugin results if they should not be committed
6. prepare a proper deployment guide for demo or production use

---

## License

See [main/LICENSE](main/LICENSE).
