<div align="center">

# 🛰️ Agninetra · SIH26162

**Autonomous detection & classification of industrial fires and persistent thermal sources**

*Disambiguating routine refinery flaring from catastrophic industrial fires using sub-pixel satellite radiometry, temporal persistence profiling, and multi-agent Bayesian fusion.*

<br/>

[![Live](https://img.shields.io/badge/LIVE-26162.vlkn.qzz.io-2a75d3?style=for-the-badge)](https://26162.vlkn.qzz.io)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org)
[![React](https://img.shields.io/badge/React-19-149eca?style=flat-square&logo=react)](https://react.dev)
[![FastAPI](https://img.shields.io/badge/FastAPI-Python%203.11-009688?style=flat-square&logo=fastapi)](https://fastapi.tiangolo.com)
[![LangGraph](https://img.shields.io/badge/LangGraph-6--agent%20swarm-1c3c3c?style=flat-square)](https://langchain-ai.github.io/langgraph/)
[![MapLibre](https://img.shields.io/badge/MapLibre%20GL-5-396cb2?style=flat-square)](https://maplibre.org)
[![Deck.gl](https://img.shields.io/badge/Deck.gl-9-ff6b6b?style=flat-square)](https://deck.gl)

**Sponsor:** National Technical Research Organisation (NTRO) · **Problem Statement:** SIH26162
**Domain:** Geospatial Intelligence (GEOINT) · Thermal Remote Sensing · Multi-Agent AI

</div>

---

## 📸 Screenshots

### Landing — 3D globe with live hotspot markers
![Landing page with 3D globe and live thermal detections](docs/screenshots/01-landing.png)

### Tactical Map — heatmap clustering, classification filters, 24h timeline scrubber
![Tactical map with heatmap clusters and classification legend](docs/screenshots/02-tactical-map.png)

### Event Detail — multi-agent assessment, satellite imagery, radiometric telemetry
![Event detail view with AI incident assessment](docs/screenshots/09-event-detail.png)

<details>
<summary><b>More screenshots</b> (mission console, analytics, copilot, model validation, event stream, audit logs)</summary>

<br/>

**Mission Console — swarm telemetry and live operations**
![Mission console dashboard](docs/screenshots/03-dashboard.png)

**Analytics — classification breakdown and trend analysis**
![Analytics dashboard](docs/screenshots/04-analytics.png)

**Tactical Copilot — grounded LLM assistant over live event data**
![Copilot interface](docs/screenshots/05-copilot.png)

**Model Validation — ensemble metrics and class performance**
![Model validation page](docs/screenshots/06-model-validation.png)

**Event Stream — filterable detection feed**
![Events list](docs/screenshots/07-events.png)

**Audit Logs — immutable agent reasoning trail**
![Audit logs](docs/screenshots/08-audit-logs.png)

</details>

---

## 🎯 The Problem

NASA's FIRMS system publishes thousands of thermal anomalies per day from MODIS (1 km) and VIIRS (375 m) sensors. **It tells you *where* it is hot — not *what* is burning.**

A flare stack at a Jamnagar refinery and an ethylene cracker explosion produce nearly identical signatures on a single overpass. A Punjab stubble fire and a Uttarakhand forest fire are indistinguishable from brightness temperature alone.

Agninetra resolves this by combining **six specialised agents** into a single evidence-weighted verdict:

| Challenge | How it is handled |
|---|---|
| Persistent industrial heat co-locates with real fires | 30-day per-facility thermodynamic baseline + CDE Z-score deviation |
| 375 m pixels mix multiple ground sources | OSM facility containment + Sentinel-2 SWIR sub-pixel patches |
| Cloud cover blinds optical validation | Sentinel-1 SAR C-band coherence fallback |
| No ground-truth label set | Supervised ensemble + uncertainty-aware deferral to analysts |
| Thousands of hotspots/day | H3 hex indexing + Redis-backed dedup cache |

---

## 🧠 Architecture

```
                    ┌──────────────────────────────┐
                    │   NASA FIRMS · VIIRS 375 m   │
                    │   NRT + NOAA-20 + MODIS      │
                    └──────────────┬───────────────┘
                                   │  adaptive poll (5–15 min)
                                   ▼
                  ┌────────────────────────────────────┐
                  │  Ingestion Pipeline                │
                  │  dedup cache · H3 indexing · bbox  │
                  └────────────────┬───────────────────┘
                                   ▼
        ┌──────────────────────────────────────────────────────┐
        │              LangGraph 6-Agent Swarm                 │
        │                                                      │
        │  ① Spatial      → OSM containment, land cover, H3    │
        │  ② Temporal     → 30-day FRP/BT Z-scores, TPI        │
        │  ③ Vision       → Sentinel-2 SWIR + Sentinel-1 SAR   │
        │  ④ Dispersion   → ERA5 wind, Gaussian puff hazard    │
        │  ⑤ Orchestrator → class-conditional Bayesian fusion  │
        │  ⑥ Dispatcher   → 4-tier alert gating & dispatch     │
        └────────────────┬─────────────────────────────────────┘
                         ▼
        ┌──────────────────────────────────────────────────────┐
        │  FastAPI  ·  REST + WebSocket  ·  Redis  ·  Event    │
        │  store (persisted) · audit log · LLM copilot tools   │
        └────────────────┬─────────────────────────────────────┘
                         ▼
        ┌──────────────────────────────────────────────────────┐
        │  Next.js 16 · MapLibre GL 5 · Deck.gl 9 · React 19   │
        │  Tactical map · console · analytics · copilot        │
        └──────────────────────────────────────────────────────┘
```

### The six agents

| # | Agent | Responsibility | Key outputs |
|---|---|---|---|
| 1 | **Spatial** | Facility containment against a 241-asset Indian registry, ESA WorldCover land class, H3 r8 indexing, nearest-facility distance | `facility`, `land_cover`, `distance_km` |
| 2 | **Temporal** | Rolling 30-day FRP/brightness baseline per H3 cell, thermodynamic Z-scores, diurnal anomaly, Temporal Persistence Index | `frp_zscore`, `bt_zscore`, `tpi` |
| 3 | **Vision** | Sentinel-2 SWIR composite (B12/B11/B8A) and Sentinel-1 SAR coherence change detection, cloud-aware | `predicted_class`, `cloud_coverage_pct` |
| 4 | **Dispersion** | ERA5 10 m wind, Gaussian puff plume model, population exposure at 5/10/20 km | hazard zones, `recommended_action` |
| 5 | **Orchestrator** | Class-conditional Bayesian posterior fusion with consensus boosting; CDE severity scoring | `final_classification`, `final_confidence` |
| 6 | **Dispatcher** | Four-tier alert gating (CRITICAL → WARNING → WATCH → INFO) and multi-channel fan-out | `alert_severity`, dispatch results |

### Classification taxonomy

| Class | Meaning | Typical trigger |
|---|---|---|
| `INDUSTRIAL_FIRE_EMERGENCY` | Uncontrolled fire at an industrial asset | >4σ CDE deviation + multi-sensor confirmation |
| `PERSISTENT_INDUSTRIAL_FLARE` | Normal, continuous operational flaring | Within facility baseline, stable thermodynamics |
| `AGRICULTURAL_BURNING` | Crop residue burning | Cropland land cover, low facility proximity |
| `WILDFIRE` | Forest / vegetation fire | Tree cover, no facility containment |
| `DEFERRED_FOR_ANALYST` | Low-confidence, escalated to human review | Uncertainty above deferral threshold |

---

## 🧪 Machine Learning

A **16-feature `VotingClassifier` ensemble** (scikit-learn + XGBoost members) scores each hotspot:

```
FRP · brightness temp · day/night · confidence · distance to facility ·
inside OSM facility · land cover class · CDE Z-score ·
latitude · longitude · distance to power/mining/cropland/forest ·
30-day persistence count
```

Predictions include **uncertainty quantification** — high-epistemic-uncertainty events are automatically deferred to an analyst review queue rather than guessed.

---

## 🗺️ Geographic Resolution

Every event is labelled with a city and state. Getting this right at national scale is harder than it looks, and the implementation handles it explicitly:

- **Facility events resolve exactly** — a generated `facility-states.ts` map carries the authoritative state for all 241 registered assets, so a label can never be guessed from coordinates.
- **All 28 states + 8 UTs** are covered by bounding boxes (a previous version covered only 18, which mislabelled Telangana as Maharashtra, Delhi as Haryana and Goa as Karnataka).
- **Smallest-containing-box wins**, so compact UTs (Delhi, Chandigarh, Puducherry) are never swallowed by larger neighbours.
- **Tamil Nadu is modelled as three latitude belts**, because its western border runs near 12.9°N — a single box would incorrectly absorb Bengaluru.
- **City labels are restricted to cities inside the resolved state**, so city and state can never disagree.
- Matching is **word-boundary and longest-key-first**; the earlier substring approach resolved *"Visakhapatnam"* as *"Patna"* because `patna` appears inside `visakhapatnam`.

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 20 |
| Python | ≥ 3.11 |
| npm | ≥ 10 (pnpm works too, but pnpm 11+ requires Node ≥ 22.13) |

### 1. Install

```bash
git clone https://github.com/shubh7mx/Agninetra.git
cd Agninetra

# JavaScript dependencies (npm workspaces)
npm install

# Python environment
python3 -m venv venv
./venv/bin/pip install -r apps/api/requirements.txt
```

### 2. Configure

```bash
cp .env.example .env
```

Minimum required keys:

```ini
FIRMS_API_KEY=your_nasa_firms_key      # https://firms.modaps.eosdis.nasa.gov/api/map_key/
OPENROUTER_API_KEY=your_key            # optional — enables the LLM copilot
SITE_URL=http://localhost:3000
```

> The frontend resolves the API **same-origin** at runtime (`/api/v1`), so no
> `NEXT_PUBLIC_API_URL` is needed — the same build works on localhost, a LAN IP,
> or a public domain without rebuilding.

### 3. Run

```bash
# Backend
./venv/bin/python -m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000 --reload

# Frontend (separate terminal)
cd apps/web && npm run dev
```

Open **http://localhost:3000** — API docs at **http://localhost:8000/docs**.

### Optional: full infrastructure

Redis is recommended (dedup cache + WebSocket fan-out); PostGIS, Redpanda, RisingWave, Qdrant and MinIO are included in `docker-compose.yml` for the complete reference stack.

```bash
docker compose up -d redis postgres
```

The application degrades gracefully without any of them — Redis falls back to an in-process cache and the API reports `"redis": "OFFLINE (in-memory fallback)"`.

---

## 🌐 Deployment

The reference deployment runs on a **Proxmox LXC container** (Debian 12, unprivileged, 3 vCPU / 5 GB RAM) behind Nginx and a Cloudflare Tunnel.

```
Cloudflare Tunnel → http://192.168.1.50:80
                          │
                      Nginx  :80 / :443
                        ├── /        → Next.js  127.0.0.1:3000  (PM2)
                        ├── /api/    → FastAPI  127.0.0.1:8000  (PM2)
                        └── /ws/     → FastAPI WebSocket alias
                          │
                      Redis 127.0.0.1:6379
```

| Concern | Solution |
|---|---|
| Process supervision | **PM2** — `sih26162-api` and `sih26162-web`, `pm2 save` + `pm2 startup` for reboot survival |
| Reverse proxy | **Nginx** — routes `/`, `/api/`, `/ws/`; WebSocket upgrade headers on `/api/` |
| TLS / ingress | **Cloudflare Tunnel** — no inbound ports exposed, works behind CGNAT |
| Deploy command | **`sih-up`** — one command: pull → pip → hard API restart → build → reload → health gates |

```bash
sih-up          # pull, rebuild, restart, verify
pm2 status      # process state
pm2 logs sih26162-api --lines 50
```

See **[deploy/HOMELAB.md](deploy/HOMELAB.md)** for the full runbook, including the LXC-specific fixes (systemd sandboxing for Redis, `daemonize no`, single-worker requirement).

---

## 📡 API Reference

Base URL: `/api/v1` · Interactive docs: `/docs`

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Component health, data-source status, self-healing stats |
| `GET` | `/events` | Filterable hotspot feed (`classification`, `severity`, `is_critical`, `limit`) |
| `GET` | `/events/{id}` | Single event with full agent reasoning trace |
| `GET` | `/events/timeline` | Time-bucketed aggregations for the scrubber |
| `GET` | `/stats` | Event store, WebSocket and log statistics |
| `GET` | `/analytics/summary` | Classification breakdown and accuracy metrics |
| `GET` | `/facilities` | Registered industrial asset registry |
| `GET` | `/logs` | Audit / agent reasoning log stream |
| `POST` | `/copilot/query` | Grounded LLM assistant over live data |
| `WS` | `/ws/alerts` | Live classified event stream |
| `WS` | `/ws/logs` | Live agent reasoning stream |

<details>
<summary><b>Example: health response</b></summary>

```json
{
  "status": "OPERATIONAL",
  "version": "1.0.0",
  "components": {
    "event_store": { "healthy": true, "events_stored": 1867, "critical_alerts": 1 },
    "firms_worker": { "healthy": true, "events_processed": 200, "polls_completed": 2,
                      "mode": "PEAK_DAY (High-Frequency 5m)" },
    "redis": "CONNECTED",
    "agent_swarm": "READY (6-agent LangGraph)"
  },
  "data_sources": {
    "nasa_firms": "VIIRS S-NPP 375m NRT + OpenData + simulation fallback",
    "osm_facilities": "241 Indian industrial facilities across 36 States & UTs"
  }
}
```
</details>

---

## 🗃️ Data Sources

| Source | Purpose | Access |
|---|---|---|
| **NASA FIRMS** VIIRS S-NPP / NOAA-20 (375 m NRT) | Primary thermal anomaly feed | Free API key |
| **Sentinel-2 MSI** (B12/B11/B8A) | Sub-pixel SWIR fire validation | Copernicus Data Space (CDSE) |
| **Sentinel-1 SAR** C-band | Through-cloud burn scar / coherence change | CDSE |
| **OpenStreetMap** Overpass | Industrial facility geometry | Free |
| **ESA WorldCover 2021** (10 m) | Land-cover class | Free |
| **ERA5** reanalysis | Wind field for dispersion modelling | Copernicus CDS |

---

## 📁 Project Structure

```
Agninetra/
├── apps/
│   ├── api/                    FastAPI backend
│   │   ├── main.py             app, lifespan, background FIRMS worker
│   │   ├── config.py           pydantic-settings (.env driven)
│   │   ├── core/               event store, log store, redis, ws manager, LLM tools
│   │   ├── models/             Pydantic schemas
│   │   └── routes/             health · events · facilities · analytics · logs · copilot · ws
│   └── web/                    Next.js 16 frontend
│       └── src/
│           ├── app/            routes: / · /map · /dashboard · /events · /analytics
│           │                          /copilot · /audit-logs · /model-validation
│           ├── components/     32 components (TacticalMap, EarthGlobe, TimelineScrubber…)
│           └── lib/            api client · hooks · location-resolver · facility-states
├── packages/
│   ├── agents/                 6-agent LangGraph swarm + ML ensemble + facility registry
│   ├── ingestion/              FIRMS poller, OSM extractor, baseline seeder
│   ├── database/               Drizzle schema (optional PostGIS layer)
│   └── data/                   ground-truth fixtures
├── deploy/                     nginx.conf · ecosystem configs · HOMELAB.md runbook
└── docs/screenshots/           README images
```

---

## ⚠️ Known Limitations

- **Open-field hotspots** (no facility attached) resolve their state from bounding boxes. India's borders are not axis-aligned, so a few points straddling a state border may still pick a neighbour. Facility-attached events — the overwhelming majority of industrial detections — resolve exactly.
- **Sentinel-2 validation is asynchronous.** Cloud cover during the monsoon can delay optical confirmation; Sentinel-1 SAR is the fallback.
- **The 30-day temporal baseline needs 30 days of history.** New facilities start on heuristic priors until the baseline matures.
- **`/api/v1/facilities` currently serves a small mock list.** The authoritative 241-asset registry powers the spatial agent and the map labels, but is not yet exposed through that endpoint.
- **Simulation fallback is intentional.** When NASA returns insufficient Indian detections, the pipeline augments with high-fidelity simulated hotspots so the UI and swarm remain demonstrable offline.

---

## 🤝 Acknowledgements

NASA FIRMS · ESA Copernicus (Sentinel-1/2, WorldCover) · OpenStreetMap contributors · ECMWF ERA5 · NTRO for the problem statement.

<div align="center">

**Built for Smart India Hackathon 2026** · Live at [26162.vlkn.qzz.io](https://26162.vlkn.qzz.io)

</div>
