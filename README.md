# NetVision – Computer Networking Simulator & Network Monitoring Dashboard

**NetVision** is an interactive educational computer networking platform designed to help students understand networking fundamentals through live visual simulations, animated packet flows, telemetry charts, practical diagnostic labs, and persistent progress tracking.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite, Lucide Icons
- **Topology Visualization:** React Flow (`@xyflow/react`)
- **Monitoring Charts:** Recharts (`AreaChart`, `LineChart`, `BarChart`)
- **Backend:** Python 3.11+, FastAPI, Pydantic v2, Uvicorn
- **Database:** SQLite (`netvision.db`)
- **API Documentation:** OpenAPI / Swagger UI (`/docs`) and ReDoc (`/redoc`)

---

## System Architecture

NetVision follows a clean three-tier client–server architecture:

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       React + TypeScript SPA (Vite)                     │
│  Sidebar & Topbar (Search, Theme, Progress) + 8 Modules + Learning Hub  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ REST / JSON (/api/*)
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         FastAPI Application Layer                       │
│  Pydantic v2 Validation  ──▶  Modular Routers  ──▶  Simulation Engines  │
│  (preferences, topology, networking, monitoring, security, lab, learn)  │
└───────────────────────────────────┬─────────────────────────────────────┘
                                    │ sqlite3
                                    ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                         SQLite Persistence Layer                        │
│  user_preferences  │  topologies  │  simulation_history  │ firewall_rules│
└─────────────────────────────────────────────────────────────────────────┘
```

### Request & Simulation Lifecycle
1. **UI Interaction:** A student triggers a simulation or updates state in a module (e.g., sending a packet across a topology, testing a firewall ACL rule, or computing a CIDR subnet).
2. **Typed API Client (`frontend/src/api/client.ts`):** Sends validated JSON payloads over REST to `/api/*` (proxied to FastAPI in development via `vite.config.ts` or directed to `VITE_API_HOST` in production).
3. **Validation & Routing (`backend/app/models.py` & `routers/`):** FastAPI enforces request schemas using Pydantic v2 and delegates to the corresponding domain router.
4. **Simulation & Persistence (`backend/app/database.py`):** The router computes the networking result (e.g., BFS shortest-path routing, `ipaddress` CIDR math, top-down ACL matching, TCP/UDP sequence modeling), logs the activity into SQLite, and returns structured step-by-step data for frontend animation.

---

## Project Structure

```text
netvision/
├── README.md
├── render.yaml                      # Multi-service blueprint manifest (API + Static UI)
├── backend/
│   ├── requirements.txt
│   └── app/
│       ├── __init__.py
│       ├── main.py                  # FastAPI entrypoint, CORS, lifespan seeding
│       ├── database.py              # SQLite schema & default seed data
│       ├── models.py                # Pydantic request/response schemas
│       └── routers/
│           ├── preferences.py       # Theme, module completion & simulation history
│           ├── topology.py          # Module 1: Topology graph & BFS packet routing
│           ├── networking.py        # Modules 2, 3, 4, 6 (OSI, TCP/UDP, IP, DNS/DHCP)
│           ├── monitoring.py        # Module 5: Live telemetry & traffic profiles
│           ├── security.py          # Module 7: Firewall ACL engine & security concepts
│           ├── lab.py               # Module 8: Ping, Traceroute, DNS, Handshake
│           └── learning.py          # Quizzes, Interview Q&A & Global Topic Search
└── frontend/
    ├── package.json
    ├── vite.config.ts               # Development proxy (/api -> 127.0.0.1:8000)
    ├── tailwind.config.js
    └── src/
        ├── App.tsx
        ├── api/client.ts            # Typed REST API client
        ├── context/AppContext.tsx   # Theme, active module & progress state
        ├── types/index.ts           # Shared TypeScript interfaces
        └── components/
            ├── Layout/              # Sidebar & Topbar (search, theme, API status)
            └── Modules/             # Dashboard Overview, Modules 1–8 & Learning Center
```

---

## Core Modules

1. **Dashboard Overview:** Aggregated KPI cards, module launcher grid, live Recharts traffic preview, learning progress indicator, and SQLite simulation history log.
2. **Module 1 – Network Topology Simulator:** Interactive React Flow canvas for PCs, Switches, Routers, and Servers. Supports adding/deleting/linking devices, switching presets (`Campus`, `Home`, `Mesh`), and running BFS shortest-path packet simulations showing Source/Destination IPs, TTL decrements, and Layer 2 MAC rewrites per hop.
3. **Module 2 – OSI Model Visualization:** Interactive 7-layer stack displaying PDUs, protocols, devices, real-world examples, and a 14-step animated encapsulation/de-encapsulation walkthrough (`L7 -> L1 -> L7`).
4. **Module 3 – TCP vs UDP Simulator:** Compares connection-oriented TCP (3-way handshake, sequence numbers, ACKs, packet loss & retransmissions) against connectionless UDP across Web Browsing, File Transfer, Video Streaming, and Online Gaming.
5. **Module 4 – IP Addressing & Subnetting:** IPv4 CIDR/subnet calculator powered by Python's `ipaddress` library (network, broadcast, usable host range, wildcard mask, binary representation, RFC 1918 detection), IPv4 vs. IPv6 reference, and a backend-verified subnetting practice challenge.
6. **Module 5 – Network Monitoring Dashboard:** Live-polling Recharts (`AreaChart`, `LineChart`, `BarChart`) displaying upload/download throughput, bandwidth utilization, latency/jitter, packet loss, interface tables, and traffic profile controls (`normal`, `heavy_load`, `packet_loss`).
7. **Module 6 – DNS & DHCP Simulation:** Step-by-step hierarchical DNS lookup (`Client -> Resolver -> Root -> TLD -> Authoritative`) and 4-step DHCP `DORA` (`Discover -> Offer -> Request -> Acknowledge`) IP lease negotiation.
8. **Module 7 – Network Security:** Top-down firewall ACL rule manager (create, toggle, delete, reset) with a live packet evaluation trace and Implicit Deny policy, plus VPN, HTTPS/TLS, and secure vs. insecure payload comparisons.
9. **Module 8 – Practical Networking Lab:** Simulated diagnostic terminal and step-by-step explanations for `ping`, `traceroute`, `dig` DNS lookup, TCP 3-way handshake, and Switch/Router Layer 2 & Layer 3 forwarding.
10. **Learning Center & Global Search:** Server-graded networking quizzes saved to SQLite, difficulty-filtered interview Q&A, and debounced search across all modules and concepts.

---

## Database Schema (SQLite)

Initialized automatically on startup via `init_db()` in `backend/app/database.py`:

| Table | Purpose |
| :--- | :--- |
| `user_preferences` | Stores theme (`dark`/`light`), active module, completed modules list, best quiz score, and attempt count. |
| `topologies` | Persists the active topology name, device nodes (`nodes_json`), and links (`edges_json`). |
| `simulation_history` | Audit log of executed simulations across topology, TCP/UDP, subnetting, DNS/DHCP, security, and lab modules. |
| `firewall_rules` | Stores priority-ordered ACL rules (`ALLOW`/`DENY`, protocol, source IP/CIDR, destination port, enabled flag). |

---

## REST API Overview

Full interactive documentation is exposed by FastAPI at `/docs` (Swagger UI) and `/redoc`.

- **Health & Preferences:** `GET /api/health`, `GET/PUT /api/preferences`, `POST /api/preferences/reset-progress`, `GET/DELETE /api/history`
- **Topology (M1):** `GET/PUT /api/topology`, `POST /api/topology/reset`, `POST /api/topology/simulate`
- **Core Networking (M2–M4, M6):** `GET /api/networking/osi-layers`, `POST /api/networking/tcp-udp/simulate`, `POST /api/networking/subnet/calculate`, `POST /api/networking/subnet/check-practice`, `GET /api/networking/ip-reference`, `POST /api/networking/dns/simulate`, `POST /api/networking/dhcp/simulate`
- **Monitoring (M5):** `GET /api/monitoring/metrics`, `POST /api/monitoring/mode`
- **Security (M7):** `GET/POST /api/security/firewall/rules`, `PATCH /api/security/firewall/rules/{id}/toggle`, `DELETE /api/security/firewall/rules/{id}`, `POST /api/security/firewall/reset`, `POST /api/security/firewall/test`, `GET /api/security/concepts`
- **Practical Lab (M8):** `POST /api/lab/ping`, `/traceroute`, `/dns-lookup`, `/tcp-handshake`, `/router-switch`
- **Learning & Search:** `GET /api/learning/quiz`, `POST /api/learning/quiz/submit`, `GET /api/learning/interview-qa`, `GET /api/learning/search`

---

## Running Locally

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)

```bash
cd frontend
npm install
npm run dev
```

- Application UI: `http://localhost:5173`
- Swagger API Docs: `http://127.0.0.1:8000/docs`
