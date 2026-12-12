const path = require("path");
const APP_DIR = __dirname;

module.exports = {
  apps: [
    {
      name: "sih26162-api",
      script: path.join(APP_DIR, "venv/bin/python3"),
      args: "-m uvicorn apps.api.main:app --host 127.0.0.1 --port 8000 --workers 1",
      cwd: APP_DIR,
      interpreter: "none",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "900M",
      env: {
        PYTHONPATH: APP_DIR,
        PYTHONIOENCODING: "utf-8",
        ENVIRONMENT: "production",
      },
    },
    {
      name: "sih26162-web",
      script: path.join(APP_DIR, "node_modules/next/dist/bin/next"),
      args: "start -p 3000 -H 127.0.0.1",
      cwd: path.join(APP_DIR, "apps/web"),
      interpreter: "node",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "900M",
      env: {
        NODE_ENV: "production",
        PORT: "3000",
      },
    },
  ],
};
