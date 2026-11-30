# Security Policy

> **Language**: **English** | [简体中文](./SECURITY.zh-CN.md)

## Privacy & PII Guardrails
- `AgentPrismForm` treats phone numbers, ID cards, bank cards, and emails as PII (`detectFieldPiiLevel`).
- `SubmissionEnvelope.readableData` and CSV exports mask PII by default (`maskPii: true`) and neutralize CSV formula injection (`=`, `+`, `-`, `@`).
- `hub-webhook` / `form_hub_webhook` defaults to `dryRun: true` and signs outbound payloads with `Idempotency-Key` and HMAC-SHA256 (`X-PrismForm-Signature`).
- The local preview server binds strictly to `127.0.0.1` with same-origin checks and a 256 KB body limit.

## Reporting a Vulnerability
Please open a GitHub Security Advisory (private vulnerability report) rather than a public issue, and include minimal reproduction steps without real personal data.
