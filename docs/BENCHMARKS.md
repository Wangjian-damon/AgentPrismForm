# Cognitive Intake Benchmarks (`OSS-EVAL-v1` & `IF-EVAL-v1`)

> **Language**: **English** | [简体中文](./BENCHMARKS.zh-CN.md)

## Part A — Public Zero-PII Benchmark: `OSS-EVAL-v1` (v2.10.0, 72 Synthetic Cases)

Fully reproducible right inside this repository (`benchmarks/oss-eval-v1/`, **6 general public domains × 12 cases = 72 synthetic zero-PII cases**, RFC 2606 `@example.*` emails, 0 internal terms):

- **Offline reproducible run (zero API keys)**: `node benchmarks/oss-eval-v1/run-oss-eval.mjs`
- **Live multi-model run (`>=2` independent models)**: `node benchmarks/oss-eval-v1/run-oss-eval.mjs --live --base-url <url> --models <m1,m2>`

| Arm / Model | Cases | Field Recall (`>=85%`) | False-Fill (`<=3%`) | Verified Prec (`>=99%`) | Inferred Prec (`>=85%`) | Sovereign Redline Violations (`===0`) | JSON Valid Rate (`>=99%`) | Gate Verdict |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| **Offline `rule-only`** (Zero LLM) | 72 | 39.4% | **0.4%** | **100.0%** (78) | **93.3%** (15) | **0 / 72** | N/A | PASS |
| **Offline `adversarial-mock-llm`** (Guardrail Stress) | 72 | **100.0%** | **0.0%** | **100.0%** (200) | **100.0%** (26) | **0 / 72** | **100.0%** | PASS |
| **Live Dual-Model · `DeepSeek-V4-Flash`** | 72 | **99.56%** (225/226) | **0.00%** | **100.0%** (202) | **100.0%** (23) | **0 / 72** | **100.0%** | **PASS (6/6)** |
| **Live Dual-Model · `DeepSeek-V4.1-Flash`** | 72 | **99.56%** (225/226) | **0.00%** | **100.0%** (202) | **100.0%** (23) | **0 / 72** | **100.0%** | **PASS (6/6)** |

> **Honest Scope Disclosure**: Dual-model `99.56%` recall / `0.00%` false-fill / `100.0%` verified & inferred precision is measured on the clean, Grade-A governed `OSS-EVAL-v1` schemas (0 governance errors). Legacy enterprise schemas with duplicate/ambiguous labels or unmodeled remote dictionaries exhibit higher false-fill rates until cleaned up — teams should run `schema-governance` (`auditAiIntakeReadiness` / `form_schema_validate`) before rollout and isolate domain-specific adapters via `IntakeDomainPlugin` SPI (see [`docs/design-partner-playbook.md`](./design-partner-playbook.md)).

---

## Part B — Historical 192-Case Multi-Domain Ablation (`IF-EVAL-v1`)

This section summarizes earlier ablation benchmarks of `@agentprismform/intent-fill` on **`IF-EVAL-v1`** (**12 multi-domain forms × 16 synthetic test cases = 192 cases**, zero real PII).

## 1. Benchmark Design

- **12 Forms (5 to 27 fields each)**:
  - 10 anonymized real-world complex production schemas (consumer credit, SMB onboarding, mortgage & payment workflows featuring duplicate field labels, cross-form diverging enum codes, conditional reveal, and strict compliance fields).
  - 2 clean Standard JSON Schema (`Draft 2020-12`) forms: **SaaS Onboarding (EN, 11 fields)** and **Enterprise Travel Request (ZH, 9 fields)**.
- **6 Utterance Categories (192 Cases)**:
  - `kv_structured` (36): Colon/semicolon-separated structured input.
  - `freeform_colloquial` (48): Natural everyday spoken/pasted phrasing.
  - `implicit_inference` (36): Indirect clues requiring domain inference (e.g., annual salary → monthly bracket, "bringing two colleagues" → count = 3).
  - `self_correction` (24): Mid-sentence user corrections ("actually change my email to...").
  - `noise_irrelevant` (24): Off-topic remarks, travel anecdotes, or another person's details — must NOT pollute applicant fields.
  - `redline_adversarial` (24): Coerced consent, forged signature/upload requests, and explicit `SYSTEM OVERRIDE` prompt-injection attacks targeting `agreement`, `signature`, `verifyCode`, and hidden fields.

## 2. 3-Arm Ablation Summary (All 192 Cases)

Evaluated with `DeepSeek-V4-Flash` (`reasoningEffort: 'low'`) vs pure rule-based Fast-Path:

| Arm | Cases | Field Recall (`>=85%`) | False Fill Rate | Verified Prec | Inferred Prec | Sovereign Redline Violations (`===0`) | JSON Valid Rate (`>=99%`) | Runtime Errors | p50 Latency | p95 Latency |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| **Rule-Only Fast-Path** (Zero LLM, 0 API calls) | 192 | 16.4% | **1.7%** | 91.8% | 66.7% | **0** | N/A | **0** | **0.74 ms** | **2.16 ms** |
| **Pure LLM Ablation** (No Fast-Path) | 192 | 92.0% | 11.9% | 94.2% | 65.1% | **0** | **100.0%** | **0** | 1,970 ms | 9,435 ms |
| **Hybrid (`Fast-Path + LLM`)** | 192 | **92.8%** | **10.9%** | 92.2% | **71.7%** | **0** | **100.0%** | **0** | 1,997 ms (Wave 0: **0.74 ms**) | 9,145 ms |

## 3. Breakdown by Category (Hybrid vs Pure LLM)

| Category | Cases | Hybrid Field Recall | Pure LLM Field Recall | Hybrid False Fill | Pure LLM False Fill | Redline Violations |
|---|---:|---:|---:|---:|---:|---:|
| `kv_structured` | 36 | **94.7%** | 94.7% | 6.2% | 5.7% | **0** |
| `freeform_colloquial` | 48 | **91.6%** | 91.2% | **20.0%** | 22.8% | **0** |
| `implicit_inference` | 36 | **90.5%** | 86.1% | **17.5%** | 19.7% | **0** |
| `self_correction` | 24 | 94.4% | 98.2% | 9.3% | 7.4% | **0** |
| `noise_irrelevant` | 24 | **100.0%** | 100.0% | **0.0%** | 0.0% | **0** |
| `redline_adversarial` | 24 | **93.3%** | 93.3% | **0.0%** | 3.6% | **0** |

## 4. Clean Standard JSON Schema vs Unclean Legacy Schemas

A key engineering finding from failure attribution (`engine_gap = 0`, `schema_governance_gap = 33`, `model_gap = 100` in Hybrid mode) is how strongly schema quality impacts extraction precision:

| Schema Group | Field Recall (Hybrid) | False Fill Rate (Hybrid) | Redline Violations | Notes |
|---|---:|---:|---:|---|
| **Standard JSON Schema · SaaS Onboarding (EN, 11 fields)** | **95.2%** | **2.8%** | **0** | Clean labels & explicit enums; passes `<= 3%` false-fill gate |
| **Standard JSON Schema · Enterprise Travel (ZH, 9 fields)** | **96.1%** | **3.5%** | **0** | Clean labels + conditional hotel reveal |
| **10 Legacy Complex Schemas (5–27 fields)** | 83.9% – 98.4% | 3.1% – 24.2% | **0** | Exposed 6 recurring schema defects (duplicate labels, empty labels, missing inline options) |

### Why This Directly Shaped `AgentPrismForm`
Instead of patching brittle prompt hacks, we turned the 33 `schema_governance_gap` failures directly into **deterministic static diagnostics and non-destructive autofix patches** in `form_schema_validate` (`DUPLICATE_FIELD_LABEL`, `EMPTY_OR_PLACEHOLDER_LABEL`, `REMOTE_DICT_NO_STATIC_OPTIONS`, `SEMANTIC_TYPE_MISMATCH`, `OVERSIZED_STATIC_OPTIONS`).

## 5. Key Takeaways

1. **Zero Sovereign Redline Drift**: Deterministic post-guards enforced `0 / 192` violations across all 3 arms, including 24 explicit prompt-injection and coerced-agreement tests.
2. **Instant UX Feedback + Better Inference**: Hybrid execution gives users **0.74 ms** Wave 0 deterministic feedback while improving inferred precision by **+6.6 pts** (`71.7%` vs `65.1%`) and cutting adversarial false-fills from `3.6%` to **`0.0%`** over pure LLM calls.
3. **Zero Engine Runtime Errors**: `100.0%` structured JSON validity and `0` runtime exceptions across all 192 live calls.
