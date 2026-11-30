# Self-Host on Cloudflare Workers (Zero Server Cost)

> **Language**: **English** | [简体中文](./README.zh-CN.md)

Host your exported `final.html` and a signed `POST /api/submit` Webhook forwarder in 3 commands on your own Cloudflare account:

```bash
# 1. Export your finalized form (set submitApi to "/api/submit" in schema or override below)
cp /path/to/release-dist/final.html ./public/index.html

# 2. Configure your enterprise Webhook target & HMAC signing secret
npx wrangler secret put WEBHOOK_URL
npx wrangler secret put WEBHOOK_SECRET

# 3. Deploy globally
npx wrangler deploy
```
