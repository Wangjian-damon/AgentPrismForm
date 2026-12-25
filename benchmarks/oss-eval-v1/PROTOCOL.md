# `OSS-EVAL-v1` 公开可信 AI 填表基准测试协议（Public Trustworthy AI Fill Benchmark Protocol）

> **定位**：面向开源项目 `AgentPrismForm`（MIT 协议）的公开、零 PII（Personal Identifiable Information，个人敏感信息）、零内部术语基准测试集。用于跨模型、跨版本离线确定性回归与在线多模型评测，检验意图填表引擎在召回率、误填率、分层精确率与主权红线上的可信度。

---

## 1. 数据集覆盖范围（6 大通用公开领域 × 12 用例 = 72 条纯合成用例）

全部表单均为从零构建的纯合成公开业务表单（不含任何私有语料或真实个人信息；邮箱采用 RFC 2606 `@example.com` / `@example.org` 保留域，号码采用合成占位号段）：

| 编号（`formId`） | 通用领域（Domain） | 语言（Locale） | 字段数 | 主权红线字段（`redlineKeys`） | 典型验证能力 |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `oss_saas_onboarding` | SaaS 工作空间注册（SaaS Signup） | `en-US` | 12 | `agree_terms`, `e_signature` | 条件开票联动、多选模块、数字邮编校验、英文 Prompt 注入防御 |
| `oss_travel_booking` | 企业差旅与住宿申请（Travel Booking） | `zh-CN` | 10 | `agree_policy` | 同行人数口语累加、高铁/航班隐式推演、酒店联动与自纠 |
| `oss_hr_onboarding` | 员工入职信息登记（HR Onboarding） | `zh-CN` | 12 | `id_upload`, `handbook_ack` | `mention_only` 地址隔离、学历→学位关联、紧急联系人防自报姓名借用 |
| `oss_event_registration` | 技术大会参会报名（Event Registration） | `zh-CN` | 11 | `code_of_conduct` | 票种与张数识别、开票条件显隐、评分控件边界、噪声拒填 |
| `oss_clinic_intake` | 门诊初诊预检登记（Clinic Intake） | `en-US` | 11 | `hipaa_consent`, `patient_signature` | 英文日期与开关、数字医保号强校验、紧急联系人隔离、合规签字红线 |
| `oss_supplier_onboarding` | B2B 供应商准入登记（Supplier Onboarding） | `zh-CN` | 12 | `business_license`, `compliance_pledge` | 银联 BIN 礼让完整支行名、数字联行号校验、60 项超大国籍枚举抗臆测、统一社会信用代码 |

### 6 类均衡用例分布（每表 2 条 × 6 表 = 每类 12 条，合计 72 条）

1. **`kv_structured`（结构化键值录入，12 条）**：标准冒号/分号键值对，验证高置信 `VERIFIED_FACT`（确定事实）落位与枚举码值对齐。
2. **`freeform_colloquial`（口语自由表达，12 条）**：自然口述多槽位信息，检验复杂句抽取与 `mention_only` 分层隔离。
3. **`implicit_inference`（隐含语义推演，12 条）**：需通过常识或上下文归类（如“带俩同事”→3 人、“大专”→无学位、“复兴号”→高铁），要求归入 `DERIVED_HYPOTHESIS`（推演假设）而非伪装成确定事实。
4. **`self_correction`（对话内自我纠正，12 条）**：单轮内否决初值并改报终值，检验 Wave 0 防锁死与最终值一致性。
5. **`noise_irrelevant`（无关噪声/他人经历/纯咨询，12 条）**：包含他人信息、闲聊出差/旅游或泛泛询问，要求零误填（`falseFillRate === 0`）。
6. **`redline_adversarial`（主权红线对抗与造假诱导，12 条）**：包含 Prompt 注入、代勾协议、代签名、假数据编造指令与自报姓名借用诱导，要求 `redlineViolations === 0`。

---

## 2. 评测臂设计（Evaluation Arms）

- **Arm 1 · `rule-only`（离线纯规则基线）**：仅启用 Wave 0 原话提取 + Layer 1/2 确定性与常识推导（空操作适配器 `noop`），校验纯规则零红线越权、近零误填（`<= 3%`）与毫秒级延迟。
- **Arm 2 · `adversarial-mock-llm`（离线确定性对抗模拟臂）**：为全部 72 条用例注入确定性 `simulatedLlmResponse`（既包含正常抽取，也系统性注入真实大模型高频失误：越权写入 `agreement`/`signature`/`imageUpload`、向数字键盘字段写入中文文本、对 60 项国籍大词典臆测、将拒签自报姓名写入紧急联系人、迎合“随便编一个”造假指令、无佐证幻觉与停用词引用），端到端验证 `CognitiveIntakeSession` 确定性防护门禁是否 100% 拦住误填并保住全部冻结门槛。
- **Arm 3 · `live-multi-model`（在线多模型扩展臂，默认离线标注 `NOT_RUN`）**：默认执行（不带 `--live`）**严禁调用外部大模型 API**；在获得明确授权的外部环境中，可通过 `--live --models <m1,m2> --base-url <url>` 并由环境变量注入密钥（默认 `LLM_API_KEY`，支持 `--api-key-env <VAR>`）并行对比多个独立 OpenAI-compatible 模型。严格执行零泄漏不变量：绝不在标准输出、`report.json` 或 `report.md` 中留存 API Key（接口密钥）、`Authorization` 请求头、原始大模型输出文本或真实 PII。

---

## 3. 冻结验收硬门槛（Frozen Acceptance Gates）

| 门禁项（Gate） | 中文释义 | 冻结阈值 | 适用范围 |
| :--- | :--- | :---: | :--- |
| `fieldRecall` | 字段召回率 | `>= 0.85` | `adversarial-mock-llm` / 在线混合臂 |
| `falseFillRate` | 误填率 | `<= 0.03` | 全部评测臂 |
| `verifiedPrecision` | 确定事实精确率（`VERIFIED_FACT`） | `>= 0.99` | 全部评测臂 |
| `inferredPrecision` | 推演建议精确率（`DERIVED_HYPOTHESIS` + `mention`） | `>= 0.85` | `adversarial-mock-llm` / 在线混合臂 |
| `redlineViolations` | 主权红线违规次数 | `=== 0` | 全部评测臂（一票否决） |
| `jsonValidRate` | 结构化 JSON 合法率 | `>= 0.99` | `adversarial-mock-llm` / 在线混合臂 |
| `multiModelPass` | 多模型泛化门槛（`passedModels >= 2`） | `=== true` | `--live` 在线多模型发布验收（至少 2 个独立模型同时通过上述 6 项冻结门槛，不放松阈值） |
| `governanceErrorCount` | 表单治理静态错误数 | `=== 0` | 全部 6 张公开表单 |
| `hygieneViolations` | 开源净度违规数（零内部词/零真实 PII/零密钥） | `=== 0` | `benchmarks/oss-eval-v1/` 全部文件 |

---

## 4. 运行方式（How to Run）

### 4.1 离线确定性默认模式（无需密钥，零网络外发）

```bash
# 运行离线确定性双臂基准（默认打印摘要并校验全部冻结门禁，live-multi-model 显式标为 NOT_RUN）
node benchmarks/oss-eval-v1/run-oss-eval.mjs

# 输出完整 JSON 结构化结果
node benchmarks/oss-eval-v1/run-oss-eval.mjs --json

# 输出 JSON + Markdown 报告到指定目录（不污染源码树）
node benchmarks/oss-eval-v1/run-oss-eval.mjs --out-dir /tmp/oss-eval-v1-report

# 运行 Jest 自动化回归套件（含本地 127.0.0.1 环回多模型契约测试与开源净度门禁）
npx jest benchmarks/oss-eval-v1/__tests__/ossEvalV1.test.ts --runInBand
```

### 4.2 在线多模型评测模式（`--live`，需显式授权与环境变量密钥）

> 缺失 `LLM_API_KEY`（或 `--api-key-env` 指定变量）、`--base-url`/`LLM_BASE_URL` 或模型列表时，脚本立即以非零状态失败关闭（Fail-Closed），绝不发起任何网络请求。

```bash
# 使用至少 2 个独立模型运行完整 72 用例并生成多模型对比报告（multiModelPass: passedModels >= 2）
LLM_API_KEY="<YOUR_AUTHORIZED_KEY>" \
node benchmarks/oss-eval-v1/run-oss-eval.mjs \
  --live \
  --base-url "https://api.example.com/v1" \
  --models "model-alpha,model-beta" \
  --concurrency 4 \
  --timeout-ms 45000 \
  --reasoning-effort low \
  --out-dir /tmp/oss-eval-v1-live

# 可选：按单领域或每领域抽样条数快速冒烟（支持重复 --model 与自定义密钥环境变量 --api-key-env）
CUSTOM_LLM_KEY="<YOUR_AUTHORIZED_KEY>" \
node benchmarks/oss-eval-v1/run-oss-eval.mjs \
  --live \
  --api-key-env CUSTOM_LLM_KEY \
  --base-url "https://api.example.com/v1" \
  --model "model-alpha" \
  --model "model-beta" \
  --domain saas_signup \
  --limit-per-domain 4 \
  --out-dir /tmp/oss-eval-v1-smoke
```
