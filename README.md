# ProbXpert

ProbXpert is a modular cybersecurity scanning platform for discovering and assessing security risks across domains, hosts, IP/DNS infrastructure, and web applications.

It combines:

- a React frontend dashboard
- an Express/MongoDB backend API
- a Python `Handler` orchestration service
- multiple plugin services for different scan types
- optional Grafana dashboards for result visualization

## What the project does

ProbXpert allows a user to:

- register and log in
- add target companies or domains
- launch scans from the dashboard
- aggregate results from multiple scanners
- view scan progress and final reports
- visualize results in charts and dashboards

## High-level architecture

```text
Frontend (React, :3000)
        |
        v
Backend API (Node/Express, :8000)
        |
        v
Handler (FastAPI, :8001)
   |        |         |         |
   v        v         v         v
SubDomains OpenVAS   IP&DNS   Application/ZAP
 :8002      :8003     :8004      :8005
```

### Service responsibilities

- **Frontend**: user interface and dashboard
- **Backend**: authentication, targets, scans, results storage, APIs
- **Handler**: orchestrates plugins and posts aggregated results back to backend
- **SubDomains plugin**: subdomain discovery
- **OpenVAS plugin**: network and host vulnerability scanning
- **IP&DNS plugin**: DNS health and IP reputation checks
- **Application plugin**: web application scanning using ZAP
- **Grafana**: optional result dashboards

## Repository structure

```text
ProbXpert/
├── main/
│   ├── backend/
│   └── frontend/
└── Plugins/
    ├── Handler/
    ├── SubDomains/
    ├── OpenVas/
    ├── IP&DNS/
    └── Application/
```

## Default ports

| Service | Port |
|---|---:|
| Frontend | 3000 |
| Backend | 8000 |
| Handler | 8001 |
| SubDomains | 8002 |
| OpenVAS | 8003 |
| IP & DNS | 8004 |
| Application | 8005 |
| Grafana | 3030 |

## Prerequisites

### Required

- **Node.js** and **npm**
- **Python 3** and **pip**
- **MongoDB** running locally or remotely
- **Docker Desktop** for containerized plugins

### Recommended

- **WSL2** for Docker-heavy scanning services
- at least **8 GB RAM** if you want to run OpenVAS

## Environment configuration

### Frontend

The frontend already uses:

- `main/frontend/.env`

Expected values:

```env
REACT_APP_API_BASE=http://localhost:8000
REACT_APP_GRAFANA_BASE=http://localhost:3030
```

### Handler

The handler uses:

- `Plugins/Handler/.env`

Typical values:

```env
DEBUG_CHK=0
REMOTE_API_KEY="your-key"
BASE_IP="127.0.0.1"
REMOTE_IP="127.0.0.1"
```

- `BASE_IP` is used by Handler to reach plugin services
- `REMOTE_IP` is used by Handler to post results back to backend

### Backend

Create a `.env` file in `main/backend/` with the values required by the codebase.

Minimum variables inferred from the backend:

```env
NODE_ENV=development
DATABASE=mongodb+srv://<username>:<password>@cluster.mongodb.net/probxpert?retryWrites=true&w=majority
DATABASE_PASSWORD=your_mongodb_password
JWT_SECRET=replace_with_a_secure_secret
JWT_EXPIRES_IN=7d
JWT_COOKIE_EXPIRES_IN=7
CAPTCHA_KEY=your_recaptcha_secret_if_used

# Optional email settings
EMAIL_FROM=no-reply@example.com
EMAIL_USERNAME=your_smtp_user
EMAIL_PASSWORD=your_smtp_password
SMTP_HOST=smtp.example.com
SMTP_PORT=587
```

## Install dependencies

### Frontend

```powershell
cd main/frontend
npm install
```

### Backend

```powershell
cd main/backend
npm install
```

### Handler

```powershell
cd Plugins/Handler
pip install -r requirements.txt
```

## How to run the project

Start services in this order.

### 1) Start MongoDB

Make sure MongoDB is running and matches the backend `DATABASE` connection string.

### 2) Start plugin containers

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

#### OpenVAS

OpenVAS is the heaviest plugin and may require Linux/WSL2 support.

```powershell
cd Plugins/OpenVas
docker build -t probxpert-openvas .
docker run -d -p 8003:8003 --name probxpert-openvas probxpert-openvas
```

> If OpenVAS is too heavy for your machine, run the rest of the platform first and treat OpenVAS as optional during local development.

### 3) Start Handler

```powershell
cd Plugins/Handler
python run.py
```

Expected port: `8001`

### 4) Start backend

```powershell
cd main/backend
npm start
```

Expected port: `8000`

### 5) Start frontend

```powershell
cd main/frontend
npm start
```

Expected port: `3000`

Then open:

- `http://localhost:3000`

## Quick run summary

If everything is configured correctly, the normal startup order is:

```text
MongoDB
-> SubDomains
-> IP&DNS
-> Application
-> OpenVAS (optional/heavy)
-> Handler
-> Backend
-> Frontend
```

## Development notes

### Backend compatibility note

This repository was updated to run with newer Node.js versions by adding a compatibility fix for `SlowBuffer` in the backend startup path.

### Hardcoded host cleanup

The project was updated to use `localhost` for local development instead of a machine-specific IP.

## Basic health checks

After startup, these endpoints should respond:

- Frontend: `http://localhost:3000`
- Backend: `http://localhost:8000`
- Handler: `http://localhost:8001/docs`
- SubDomains: `http://localhost:8002/docs` or plugin endpoint
- IP&DNS: `http://localhost:8004/docs` or plugin endpoint
- Application: `http://localhost:8005/docs` or plugin endpoint

## Example plugin endpoints

### Handler

#### Start scan

```http
POST /api/start-scan
```

```json
{
  "id": "SCAN_ID",
  "target": "example.com",
  "ports": "Shallow"
}
```

#### Get scan progress

```http
POST /api/get-scan-progress
```

```json
{
  "id": "SCAN_ID",
  "target": "example.com"
}
```

### SubDomains

```http
POST /api/discover-subdomains
```

```json
{
  "url": "example.com"
}
```

### IP & DNS

```http
POST /api/dns-health
POST /api/ip-reputation
```

```json
{
  "domain": "example.com"
}
```

### Application / ZAP

```http
POST /api/scan-web-application
```

```json
{
  "target": "example.com"
}
```

## Common problems

### Backend does not start

Check:

- MongoDB connection string is correct
- backend `.env` exists
- `npm install` completed successfully
- port `8000` is free

### Frontend cannot connect to backend

Check:

- backend is running on `http://localhost:8000`
- `main/frontend/.env` points to the same backend URL
- restart the frontend after changing `.env`

### Handler cannot reach plugins

Check:

- `Plugins/Handler/.env` has correct `BASE_IP` and `REMOTE_IP`
- plugins are actually running on ports `8002` to `8005`

### Docker build fails for plugins

Check:

- Docker Desktop is running
- internet is available for image downloads
- WSL2 integration is enabled if required

### OpenVAS fails or is very slow

This is expected on lower-spec machines. Run the platform without OpenVAS first.

## Suggested local workflow

For everyday development on Windows:

1. Start MongoDB
2. Start SubDomains, IP&DNS, and Application with Docker
3. Start Handler with Python
4. Start backend with Node.js
5. Start frontend with React
6. Add OpenVAS only when needed

## License

See `main/LICENSE`.
