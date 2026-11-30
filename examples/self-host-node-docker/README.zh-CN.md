# Node 20 / Docker 零依赖自托管示例

> **语言**：[English](./README.md) | **简体中文**

在 `GET /` 托管定稿 `final.html`，在 `POST /api/submit` 幂等接收表单数据并追加写入 `data/submissions.jsonl`，同时可选附带 HMAC-SHA256 签名转发至 `WEBHOOK_URL`。

## 本地直接运行
```bash
cp /path/to/release-dist/final.html ./final.html
PORT=8080 WEBHOOK_URL="" WEBHOOK_SECRET="" node server.mjs
```

## Docker 容器运行
```bash
docker build -t my-prism-form .
docker run -p 8080:8080 -v "$PWD/data:/app/data" my-prism-form
```
