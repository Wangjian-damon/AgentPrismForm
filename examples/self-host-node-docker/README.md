# Self-Host with Node 20 or Docker (Zero Dependencies)

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Serves your exported `final.html` on `GET /`, accepts submissions on `POST /api/submit`, writes idempotently to `data/submissions.jsonl`, and optionally forwards signed HMAC-SHA256 webhooks to `WEBHOOK_URL`.

## Run Locally
```bash
cp /path/to/release-dist/final.html ./final.html
PORT=8080 WEBHOOK_URL="" WEBHOOK_SECRET="" node server.mjs
```

## Run with Docker
```bash
docker build -t my-prism-form .
docker run -p 8080:8080 -v "$PWD/data:/app/data" my-prism-form
```
