# Cloudflare Workers 零成本自部署示例

> **语言**：[English](./README.md) | **简体中文**

3 条命令即可在自己的 Cloudflare 账号上免费托管定稿 `final.html` 与带 HMAC-SHA256 签名的 `POST /api/submit` Webhook 转发服务：

```bash
# 1. 将 release-export 导出的 final.html 放入静态目录（schema.submitApi 设为 "/api/submit"）
cp /path/to/release-dist/final.html ./public/index.html

# 2. 配置企业 Webhook 接收地址与签名密钥
npx wrangler secret put WEBHOOK_URL
npx wrangler secret put WEBHOOK_SECRET

# 3. 一键全球部署
npx wrangler deploy
```
