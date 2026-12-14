# NetVision – Computer Networking Simulator & Network Monitoring Dashboard

**NetVision** is an interactive educational computer networking platform designed for students and beginners. It combines live visual simulations, packet animations, real-time monitoring charts, interactive diagnostic labs, and SQLite-backed progress tracking.

---

## Technology Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Vite, Lucide Icons
- **Topology Visualization:** React Flow (`@xyflow/react`)
- **Monitoring Charts:** Recharts (`AreaChart`, `LineChart`, `BarChart`)
- **Backend:** Python 3.11+, FastAPI, Pydantic v2, Uvicorn
- **Database:** SQLite (`netvision/backend/netvision.db`)
- **API Docs:** Built-in Swagger UI (`/docs`) and ReDoc (`/redoc`)

---

## Project Structure

```text
netvision/
├── README.md
├── backend/
│   ├── requirements.txt
│   ├── netvision.db                 # Auto-created & seeded on first startup
│   └── app/
│       ├── __init__.py
│       ├── main.py                  # FastAPI entrypoint, CORS, Swagger UI
│       ├── database.py              # SQLite schema & default seed data
│       ├── models.py                # Pydantic request/response schemas
│       └── routers/
│           ├── preferences.py       # Theme, module progress & history
│           ├── topology.py          # Module 1: Topology & packet routing
│           ├── networking.py        # Modules 2, 3, 4, 6 (OSI, TCP/UDP, IP, DNS/DHCP)
│           ├── monitoring.py        # Module 5: Network monitoring telemetry
│           ├── security.py          # Module 7: Firewall rules & security concepts
│           ├── lab.py               # Module 8: Ping, Traceroute, DNS, Handshake
│           └── learning.py          # Quizzes, Interview Q&A & Search
└── frontend/
    ├── package.json
    ├── vite.config.ts               # Proxies /api/* to FastAPI :8000
    ├── tailwind.config.js
    └── src/
        ├── App.tsx
        ├── api/client.ts
        ├── context/AppContext.tsx
        ├── types/index.ts
        └── components/
            ├── Layout/              # Sidebar & Topbar with global search + dark/light mode
            └── Modules/             # Overview + 8 interactive modules + Learning Center
```

---

## Implemented Modules

1. **Module 1 – Network Topology Simulator:** Drag-and-drop PCs, Switches, Routers, and Servers; add devices; link cables; load presets (`Campus`, `Home`, `Mesh`); and send animated packets with Source/Destination IPs and hop-by-hop L2/L3 traces.
2. **Module 2 – OSI Model Visualization:** Interactive 7-layer stack with PDU details, protocols, hardware devices, real-world examples, and animated encapsulation/de-encapsulation flow.
3. **Module 3 – TCP vs UDP Simulator:** Compare connection-oriented TCP (3-way handshake, sequence numbers, ACKs, retransmissions) vs connectionless UDP across Web Browsing, File Transfer, Video Streaming, and Online Gaming.
4. **Module 4 – IP Addressing & Subnetting:** IPv4 CIDR/Subnet mask calculator with binary bit masks, usable host range, Private vs Public classification, IPv4 vs IPv6 reference, and an interactive practice challenge verifier.
5. **Module 5 – Network Monitoring Dashboard:** Live-polling Recharts dashboards showing upload/download Mbps, bandwidth utilization, latency/jitter, packet loss %, interface statuses, and congestion/packet-loss simulation modes.
6. **Module 6 – DNS & DHCP Simulation:** Step-by-step hierarchical DNS lookup (`Client -> Resolver -> Root -> TLD -> Authoritative`) and 4-step DHCP `DORA` (`Discover -> Offer -> Request -> Acknowledge`) lease generator.
7. **Module 7 – Network Security:** Top-down stateful/ACL firewall rule manager (create/toggle/delete/reset), live packet filter tester, VPN/HTTPS/Auth concepts, and secure vs insecure payload comparisons.
8. **Module 8 – Practical Networking Lab:** Simulated terminal labs for `ping`, `traceroute`, `dig` DNS lookup, TCP 3-way handshake, and Switch/Router Layer 2 & Layer 3 packet delivery.
9. **Learning Center & Search:** Graded networking quizzes saved to SQLite, filterable interview Q&A, module completion tracker, and instant global search bar.

---

## Setup & Execution Instructions

### 1. Start the FastAPI Backend

```bash
cd netvision/backend
python -m venv .venv

# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Backend API runs at: `http://127.0.0.1:8000`
- Interactive Swagger UI: `http://127.0.0.1:8000/docs`

### 2. Start the React + TypeScript Frontend

In a second terminal:

```bash
cd netvision/frontend
npm install
npm run dev
```

- Frontend runs at: `http://localhost:5173`
- Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

### 3. Production Build Check

```bash
cd netvision/frontend
npm run build
```

---

## Deploy on Render (Blueprint)

This repository includes a `render.yaml` Blueprint at the root for one-click deployment on [Render](https://render.com):

1. Push this repository to GitHub.
2. In the Render Dashboard, click **New +** → **Blueprint** and select your `NetVision` repository.
3. Render automatically provisions two free-tier services from `render.yaml`:
   - **`netvision-api`** (Python Web Service running FastAPI + Uvicorn with `/api/health` health check).
   - **`netvision-web`** (Static Site serving `frontend/dist` with `VITE_API_HOST` automatically wired to `netvision-api` and SPA rewrite `/* -> /index.html`).

