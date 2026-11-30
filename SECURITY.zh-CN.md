# 安全策略

> **语言**：[English](./SECURITY.md) | **简体中文**

## 隐私与敏感信息（PII）护栏
- `AgentPrismForm` 自动识别手机号、身份证号、银行卡号与邮箱等敏感字段（`detectFieldPiiLevel`）。
- `SubmissionEnvelope.readableData` 与 CSV 导出默认开启敏感信息脱敏（`maskPii: true`），并自动中和 Excel 公式注入（`=`、`+`、`-`、`@`）。
- `hub-webhook` / `form_hub_webhook` 默认 `dryRun: true`，仅在显式授权后发起外发投递，并附带 `Idempotency-Key` 与 HMAC-SHA256 签名头（`X-PrismForm-Signature`）。
- 本地预览服务严格绑定 `127.0.0.1`，开启同源校验与 256 KB 请求体上限。

## 漏洞反馈
如发现安全隐患，请通过 GitHub Security Advisory 私密通道提交，避免公开披露，并请勿在复现步骤中包含任何真实个人信息。
