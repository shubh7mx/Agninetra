# Agninetra — Homelab Deployment Runbook

Deployed on a **Proxmox LXC container** (Debian 12 bookworm), replacing the expired AWS EC2 host.

## Target host

| Item | Value |
|---|---|
| Hostname | `sih` (Proxmox VMID 104) |
| LAN address | `192.168.1.50` |
| Type | **Unprivileged** LXC container (`uid_map 0 100000 65536`) |
| Features | `nesting` OFF, `keyctl` OFF — **not required** (no Docker) |
| CPU / RAM | 3 vCPU / 5120 MB |
| Swap | 2048 MB |
| Disk volume | 25 GB (approx. 4 GB used) |
| OS | Debian GNU/Linux 12 (bookworm), Python 3.11.2 |
| App root | `/opt/agninetra` |
| Public hostname | `26162.vlkn.qzz.io` (Cloudflare Tunnel on a **separate** container) |

## What runs where

```
cloudflared (other container)
        │  http://192.168.1.50:80      <-- tunnel target (PORT 80, not 3000/8000)
        ▼
nginx  0.0.0.0:80 / :443             deploy/nginx.conf -> /etc/nginx/sites-available/agninetra
  ├── /                → 127.0.0.1:3000   Next.js 16.5.1 (PM2: sih26162-web)
  ├── /api/            → 127.0.0.1:8000   FastAPI/uvicorn (PM2: sih26162-api, --workers 1)
  ├── /ws/             → 127.0.0.1:8000/api/v1/ws/  (alias)
  └── /docs            → 127.0.0.1:8000/docs
redis-agninetra  127.0.0.1:6379      native redis-server (NOT docker)
```

Port 80 is mandatory for the tunnel: nginx is the only component that multiplexes
the web tier **and** `/api/` — pointing the tunnel at `:3000` would make every API
call 404 because the frontend calls same-origin `/api/v1`.

## Daily operations

```bash
sih-up        # pull + pip + hard API restart + build + reload + health gates
agn-up        # same script, alternate name
```

`sih-up` → `/opt/agninetra/deploy/deploy.homelab.sh` (symlink at `/usr/local/bin/sih-up`).

Individual pieces:

```bash
pm2 status
pm2 logs sih26162-api --lines 50
pm2 restart sih26162-api
systemctl status nginx redis-agninetra
nginx -t && systemctl reload nginx
redis-cli ping
curl -s http://127.0.0.1:8000/api/v1/health | head -c 400
```

## Boot persistence

| Unit | Enabled | Notes |
|---|---|---|
| `nginx` | yes | systemd |
| `pm2-root` | yes | runs `pm2 resurrect` from `/root/.pm2/dump.pm2` |
| `redis-agninetra` | yes | custom LXC-safe unit |

After adding/removing PM2 processes always run `pm2 save`, otherwise the reboot
will restore the previous process list.

Verified by an actual container reboot: both apps came back with `↺ 0` restarts.

## Environment

`/opt/agninetra/.env` (root, server-side only, chmod 600) — loaded by
`apps/api/config.py` via `Settings.Config.env_file = ".env"` (CWD-relative).

`NEXT_PUBLIC_*` is deliberately **unset**: the frontend resolves same-origin at
runtime (`getApiBase()` → `${location.host}/api/v1`), so the same build works on
the LAN IP *and* behind the tunnel with no rebuild.

## Fixes applied during homelab deployment

| Issue | Root cause | Fix |
|---|---|---|
| FIRMS area API returned **400 every poll** | bbox sent as `lat,lon,lat,lon`; NASA expects `west,south,east,north` (so `97.4` was read as a latitude) | reorder bbox when building the URL in `packages/ingestion/src/firms_poller.py` |
| `[ML Model] Error loading model artifact: No module named 'sklearn'` | `thermal_classifier_ensemble.pkl` is a sklearn `VotingClassifier` with an xgboost member; neither lib was in `requirements.txt` | added `scikit-learn` + `xgboost` |
| `redis-server` crash-looped | Debian unit sets `PrivateUsers`/`ProtectSystem=strict` (needs a mount namespace an unprivileged CT cannot create) **and** `redis.conf` has `daemonize yes` | custom `redis-agninetra.service` with `--daemonize no --supervised no` and no sandboxing |
| Duplicate FIRMS pollers | `--workers 2` gives each worker its own in-process event store / WS registry / poller | `--workers 1` (matches the app's in-process singleton design) |

## Troubleshooting

| Symptom | Check |
|---|---|
| Blank/unstyled page | CSS chunk referenced by HTML must exist in `apps/web/.next/static/chunks/`; `sih-up` gates this automatically. A stale `sih26162-web` is the usual cause — `pm2 restart sih26162-web` |
| `Backend unreachable` in browser | open the site over the **tunnel domain or LAN IP**, never `localhost`; tunnel must target port 80 |
| WebSocket fails | `wss://<host>/api/v1/ws/alerts` — nginx `/api/` must send `Upgrade`/`Connection` (it does in `deploy/nginx.conf`) |
| Redis `OFFLINE` in health | `systemctl status redis-agninetra`; runbook fix above |
| `git pull` blocked by local changes | runtime files are `skip-worktree`; `sih-up` resets them before pulling |
| OOM during build | `export NODE_OPTIONS=--max-old-space-size=2048` (already in `sih-up`) |

## Repo note

`deploy/deploy.homelab.sh` and `ecosystem.homelab.config.js` are the homelab
variants. The tracked `deploy/deploy.sh` and `ecosystem.config.js` still assume
the cloud layout (`/var/www/sih` + docker) and are left untouched.
