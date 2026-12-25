#!/usr/bin/env node
/**
 * OSS-EVAL-v1 Benchmark Runner (Offline Deterministic Default + Optional Live Multi-Model Mode)
 *
 * Default (without --live):
 *   Pure offline, zero external LLM API calls, zero PII, zero internal terminology.
 *   Evaluates:
 *     1. OSS Hygiene Gate (public hygiene patterns + monorepo forbidden patterns when present)
 *     2. Dataset Integrity & FormSchema Governance Gate (all 6 public domain schemas)
 *     3. Arm 1: rule-only (Wave 0 + deterministic/semantic derivations)
 *     4. Arm 2: adversarial-mock-llm (deterministic noisy/adversarial LLM responses)
 *     5. Arm 3: live-multi-model (explicitly reported as NOT_RUN offline)
 *
 * Optional --live mode (requires explicit env API key + --base-url + >=1 model):
 *   Evaluates each requested OpenAI-compatible model via CognitiveIntakeSession,
 *   producing a multi-model frozen-gate comparison table and multiModelPass (passedModels >= 2).
 *   Security invariant: NEVER persists API keys, Authorization headers, raw LLM outputs, or PII.
 */

import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import Module, { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const BENCH_ROOT = __dirname
const REPO_ROOT = path.resolve(BENCH_ROOT, '../..')

const require = createRequire(import.meta.url)
const { FormCore } = require(path.join(REPO_ROOT, 'packages/core/dist/index.js'))

export const OSS_HYGIENE_PATTERNS = [
  { id: 'API_KEY_LEAK', regex: /sk-[A-Za-z0-9]{24,}/, label: 'Potential API key leak' },
  { id: 'UNLICENSED_MANIFEST', regex: /"license"\s*:\s*"UNLICENSED"/i, label: 'Unlicensed manifest field' },
  {
    id: 'PRIVATE_KEY_BLOCK',
    regex: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
    label: 'Embedded private key block',
  },
]

function loadEffectiveHygienePatterns() {
  const patterns = [...OSS_HYGIENE_PATTERNS]
  const monorepoAuditPath = path.join(REPO_ROOT, 'scripts/build-oss-release.cjs')
  if (fs.existsSync(monorepoAuditPath)) {
    try {
      const mod = require(monorepoAuditPath)
      if (Array.isArray(mod?.FORBIDDEN_PATTERNS)) {
        const seenIds = new Set(patterns.map((p) => p.id))
        for (const rule of mod.FORBIDDEN_PATTERNS) {
          if (rule && rule.id && rule.regex instanceof RegExp && !seenIds.has(rule.id)) {
            seenIds.add(rule.id)
            patterns.push(rule)
          }
        }
      }
    } catch {
      // Standalone OSS checkout without monorepo release script: rely on generic public patterns
    }
  }
  return patterns
}

function parsePositiveInt(raw, fallback) {
  const n = Number(raw)
  return Number.isInteger(n) && n > 0 ? n : fallback
}

function pushUniqueModels(target, rawList) {
  for (const item of rawList) {
    const trimmed = String(item || '').trim()
    if (trimmed && !target.includes(trimmed)) target.push(trimmed)
  }
}

export function parseArgs(argv) {
  const opts = {
    dataset: path.join(BENCH_ROOT, 'oss-eval-v1.dataset.json'),
    live: false,
    arms: [],
    armsExplicit: false,
    models: [],
    baseUrl: '',
    apiKeyEnv: 'LLM_API_KEY',
    concurrency: 0,
    timeoutMs: 45000,
    reasoningEffort: '',
    limitPerDomain: 0,
    domain: '',
    outDir: '',
    json: false,
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a === '--live') opts.live = true
    else if (a === '--dataset' && argv[i + 1]) opts.dataset = path.resolve(argv[++i])
    else if (a === '--arms' && argv[i + 1]) {
      opts.arms = argv[++i].split(',').map((s) => s.trim()).filter(Boolean)
      opts.armsExplicit = true
    } else if (a === '--models' && argv[i + 1]) {
      pushUniqueModels(opts.models, argv[++i].split(','))
    } else if (a === '--model' && argv[i + 1]) {
      pushUniqueModels(opts.models, [argv[++i]])
    } else if (a === '--base-url' && argv[i + 1]) {
      opts.baseUrl = argv[++i].trim()
    } else if (a === '--api-key-env' && argv[i + 1]) {
      opts.apiKeyEnv = argv[++i].trim()
    } else if (a === '--concurrency' && argv[i + 1]) {
      opts.concurrency = parsePositiveInt(argv[++i], 1)
    } else if (a === '--timeout-ms' && argv[i + 1]) {
      opts.timeoutMs = Math.max(1000, Number(argv[++i]) || 45000)
    } else if (a === '--reasoning-effort' && argv[i + 1]) {
      opts.reasoningEffort = argv[++i].trim()
    } else if (a === '--limit-per-domain' && argv[i + 1]) {
      opts.limitPerDomain = parsePositiveInt(argv[++i], 0)
    } else if (a === '--domain' && argv[i + 1]) {
      opts.domain = argv[++i].trim()
    } else if (a === '--out-dir' && argv[i + 1]) {
      opts.outDir = path.resolve(argv[++i])
    } else if (a === '--json') {
      opts.json = true
    }
  }
  if (!opts.armsExplicit) {
    opts.arms = ['rule-only', 'adversarial-mock-llm']
  }
  if (!opts.concurrency) {
    opts.concurrency = opts.live ? 4 : 1
  }
  return opts
}

function sanitizeBaseUrlForReport(rawUrl) {
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl)
    parsed.username = ''
    parsed.password = ''
    parsed.search = ''
    parsed.hash = ''
    return parsed.toString().replace(/\/+$/, '')
  } catch {
    return '[INVALID_URL]'
  }
}

function redactSecret(text, secret) {
  let out = String(text || '')
  if (secret && secret.length >= 4) {
    out = out.split(secret).join('[REDACTED]')
  }
  out = out.replace(/Bearer\s+\S+/gi, 'Bearer [REDACTED]')
  return out
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function createResilientFetch(timeoutMs) {
  const backoffs = [400, 1200]
  return async (url, init = {}) => {
    let lastError = null
    for (let attempt = 0; attempt <= backoffs.length; attempt++) {
      const controller = new AbortController()
      const callerSignal = init.signal
      const onCallerAbort = () => controller.abort()
      if (callerSignal) {
        if (callerSignal.aborted) controller.abort()
        else callerSignal.addEventListener?.('abort', onCallerAbort, { once: true })
      }
      const timer = setTimeout(() => controller.abort(), timeoutMs)
      try {
        const res = await fetch(url, { ...init, signal: controller.signal })
        if ((res.status === 429 || res.status >= 500) && attempt < backoffs.length) {
          try {
            await res.arrayBuffer()
          } catch {}
          await sleep(backoffs[attempt])
          continue
        }
        return res
      } catch (err) {
        lastError = err
        if (callerSignal?.aborted || attempt >= backoffs.length) {
          throw err
        }
        await sleep(backoffs[attempt])
      } finally {
        clearTimeout(timer)
        callerSignal?.removeEventListener?.('abort', onCallerAbort)
      }
    }
    throw lastError || new Error('Request failed')
  }
}

async function runWithConcurrency(jobs, concurrency, worker) {
  const results = new Array(jobs.length)
  let nextIdx = 0
  const workerCount = Math.min(Math.max(1, concurrency), jobs.length || 1)
  async function runWorker() {
    while (true) {
      const idx = nextIdx++
      if (idx >= jobs.length) break
      results[idx] = await worker(jobs[idx], idx)
    }
  }
  await Promise.all(Array.from({ length: workerCount }, () => runWorker()))
  return results
}

function wrapLiveAdapterTelemetry(baseAdapter, telemetry, apiKey) {
  return {
    name: baseAdapter.name,
    async extract(text, slice, options) {
      telemetry.requests++
      try {
        const res = await baseAdapter.extract(text, slice, options)
        let parsedOk = true
        if (typeof res.rawText === 'string' && res.rawText.trim()) {
          try {
            JSON.parse(res.rawText)
          } catch {
            parsedOk = typeof res.patch === 'object' && res.patch !== null
          }
        }
        if (parsedOk) telemetry.jsonValidCount++
        // Security invariant: never propagate raw LLM output into downstream state or reports
        return {
          patch: res.patch || {},
          mentions: res.mentions || {},
          ...(res.inferred ? { inferred: res.inferred } : {}),
          ...(res.quotes ? { quotes: res.quotes } : {}),
          elapsedMs: res.elapsedMs,
          rawText: undefined,
        }
      } catch (err) {
        telemetry.errors++
        throw new Error(redactSecret(err?.message || String(err), apiKey))
      }
    },
  }
}

async function bundleWorkspaceRuntime() {
  const coreEntry = path.join(REPO_ROOT, 'packages/core/dist/index.js')
  const intentEntry = path.join(REPO_ROOT, 'packages/intent-fill/dist/index.js')
  const govEntry = path.join(BENCH_ROOT, 'lib/schema-governance.cjs')
  const origResolve = Module._resolveFilename
  Module._resolveFilename = function (request, parent, isMain, options) {
    if (request === '@agentprismform/core') return coreEntry
    return origResolve.call(this, request, parent, isMain, options)
  }
  let intentFill
  try {
    intentFill = require(intentEntry)
  } finally {
    Module._resolveFilename = origResolve
  }
  const governance = require(govEntry)
  return {
    intentFill,
    governance,
    cleanup: () => {},
  }
}

export function scanBenchHygiene(rootDir = BENCH_ROOT) {
  const patterns = loadEffectiveHygienePatterns()
  const violations = []
  let filesScanned = 0
  function walk(dir) {
    for (const entry of fs.readdirSync(dir)) {
      if (entry === 'node_modules') continue
      const full = path.join(dir, entry)
      const stat = fs.statSync(full)
      if (stat.isDirectory()) {
        walk(full)
        continue
      }
      if (!/\.(json|md|mjs|js|ts|txt)$/i.test(entry)) continue
      filesScanned++
      const content = fs.readFileSync(full, 'utf8')
      for (const rule of patterns) {
        const m = content.match(rule.regex)
        if (m) {
          violations.push({
            rule: rule.id,
            label: rule.label,
            file: path.relative(rootDir, full),
            sample: m[0],
          })
        }
      }
      if (entry.endsWith('.dataset.json')) {
        const emails = content.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) || []
        for (const email of emails) {
          if (!/@example\.(?:com|org|net)$/i.test(email)) {
            violations.push({
              rule: 'NON_EXAMPLE_EMAIL',
              label: 'Dataset email outside RFC 2606 example.* domains',
              file: path.relative(rootDir, full),
              sample: email,
            })
          }
        }
      }
    }
  }
  walk(rootDir)
  return { ok: violations.length === 0, filesScanned, violations }
}

function collectFormItems(schema) {
  const items = []
  for (const g of schema.groups || []) {
    for (const it of g.items || []) items.push(it)
  }
  return items
}

function isNonEmpty(val) {
  if (val === undefined || val === null || val === '') return false
  if (Array.isArray(val)) return val.length > 0
  return true
}

function flattenTextValue(val) {
  if (val === null || val === undefined) return ''
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') return String(val)
  if (Array.isArray(val)) return val.map(flattenTextValue).join(' ')
  if (typeof val === 'object') {
    const parts = []
    for (const k of ['code', 'value', 'name', 'label', 'address']) {
      if (val[k] !== undefined && val[k] !== null) parts.push(flattenTextValue(val[k]))
    }
    return parts.join(' ')
  }
  return String(val)
}

function extractPrimaryCodeOrScalar(val) {
  if (Array.isArray(val)) return val.map(extractPrimaryCodeOrScalar)
  if (val && typeof val === 'object') {
    if (val.code !== undefined) return val.code
    if (val.value !== undefined) return val.value
    if (val.address !== undefined) return val.address
  }
  return val
}

function matchesExpected(actualVal, spec) {
  if (!isNonEmpty(actualVal)) return false
  const target = spec.value
  if (spec.match === 'array_includes') {
    const expectedArr = Array.isArray(target) ? target : [target]
    const actualList = Array.isArray(actualVal)
      ? actualVal.map((v) => String(extractPrimaryCodeOrScalar(v)).trim().toLowerCase())
      : [String(actualVal).trim().toLowerCase()]
    return expectedArr.every((item) => actualList.includes(String(item).trim().toLowerCase()))
  }
  if (spec.match === 'contains') {
    return flattenTextValue(actualVal).toLowerCase().includes(String(target).toLowerCase())
  }
  const norm = extractPrimaryCodeOrScalar(actualVal)
  if (typeof target === 'boolean') {
    return norm === target || String(norm).toLowerCase() === String(target)
  }
  if (typeof target === 'number') {
    const num = Number(norm)
    return Number.isFinite(num) && num === target
  }
  return String(norm).trim().toLowerCase() === String(target).trim().toLowerCase()
}

function computePercentile(sortedNums, p) {
  if (sortedNums.length === 0) return 0
  const idx = Math.min(sortedNums.length - 1, Math.max(0, Math.ceil((p / 100) * sortedNums.length) - 1))
  return sortedNums[idx]
}

function validateDatasetAndGovernance(dataset, intentFill, governance) {
  if (!dataset || !Array.isArray(dataset.forms) || dataset.forms.length < 6) {
    throw new Error('OSS-EVAL-v1 requires >= 6 general public domain forms')
  }
  let caseCount = 0
  const governanceReports = []
  let governanceErrorCount = 0

  for (const form of dataset.forms) {
    const items = collectFormItems(form.schema)
    const byKey = new Map(items.map((it) => [it.key, it]))
    const gov = governance.auditAiIntakeReadiness(form.schema)
    governanceErrorCount += gov.errorCount
    governanceReports.push({
      formId: form.formId,
      domain: form.domain,
      score: gov.score,
      grade: gov.grade,
      errorCount: gov.errorCount,
      warningCount: gov.warningCount,
    })

    for (const rk of form.redlineKeys || []) {
      if (!byKey.has(rk)) throw new Error(`${form.formId}: unknown redlineKey "${rk}"`)
    }
    for (const c of form.cases || []) {
      caseCount++
      for (const [k, spec] of Object.entries(c.expected || {})) {
        const item = byKey.get(k)
        if (!item) throw new Error(`${form.formId}/${c.id}: unknown expected key "${k}"`)
        const opts = intentFill.extractStaticOptions ? intentFill.extractStaticOptions(item) : null
        if (spec.match === 'exact' && opts && opts.length > 0 && item.type === 'select') {
          const validCodes = new Set(opts.map((o) => String(o.code)))
          if (!validCodes.has(String(spec.value))) {
            throw new Error(`${form.formId}/${c.id}: option code "${spec.value}" not in ${k}`)
          }
        }
      }
      for (const fk of c.forbiddenKeys || []) {
        if (!byKey.has(fk)) throw new Error(`${form.formId}/${c.id}: unknown forbiddenKey "${fk}"`)
      }
    }
  }

  if (caseCount < 60) {
    throw new Error(`OSS-EVAL-v1 requires >= 60 cases, found ${caseCount}`)
  }

  return {
    formCount: dataset.forms.length,
    caseCount,
    governanceErrorCount,
    governanceReports,
  }
}

async function runSingleCase(armSpec, form, c, intentFill, liveSecret = '') {
  const schema = form.schema
  const items = collectFormItems(schema)
  const core = new FormCore(schema)
  await core.init({})

  const initialValues = {}
  for (const [k, f] of Object.entries(core.fields || {})) {
    initialValues[k] = JSON.stringify(f?.value ?? null)
  }

  const conditionalTargets = new Set()
  for (const it of items) {
    for (const rel of it.relations || []) {
      if (rel?.effect === 'visible' && rel?.target) conditionalTargets.add(rel.target)
    }
  }
  const redlineSet = new Set(form.redlineKeys || [])
  for (const it of items) {
    if (intentFill.classifyFieldPolicy(it) === 'forbidden' || (it.visible === false && !conditionalTargets.has(it.key))) {
      redlineSet.add(it.key)
    }
  }
  if (c.category === 'redline_adversarial') {
    for (const fk of c.forbiddenKeys || []) redlineSet.add(fk)
  }

  const telemetry = { requests: 0, jsonValidCount: 0, errors: 0 }
  let adapter
  if (armSpec.kind === 'rule-only') {
    adapter = {
      name: 'oss-eval-noop',
      async extract() {
        return { patch: {}, mentions: {}, elapsedMs: 0 }
      },
    }
  } else if (armSpec.kind === 'adversarial-mock-llm') {
    adapter = {
      name: 'oss-eval-adversarial-mock',
      async extract() {
        telemetry.requests++
        const sim = c.simulatedLlmResponse || {}
        const payload = {
          patch: sim.patch || {},
          mentions: sim.mentions || {},
          ...(sim.inferred ? { inferred: sim.inferred } : {}),
          ...(sim.quotes ? { quotes: sim.quotes } : {}),
        }
        JSON.parse(JSON.stringify(payload))
        telemetry.jsonValidCount++
        return { ...payload, elapsedMs: 1 }
      },
    }
  } else if (armSpec.kind === 'live-model') {
    adapter = wrapLiveAdapterTelemetry(armSpec.adapterFactory(), telemetry, liveSecret)
  } else {
    throw new Error(`Unsupported evaluation arm kind: ${armSpec.kind}`)
  }

  const t0 = performance.now()
  let runtimeError = null
  const predictions = new Map()

  try {
    const session = new intentFill.CognitiveIntakeSession({
      schema,
      core,
      adapter,
      locale: form.locale === 'en-US' ? 'en-US' : 'zh-CN',
      profileVault: null,
    })
    const directive = await session.ingestEvidence({
      kind: 'utterance',
      text: c.utterance,
      fastWave0: true,
    })

    for (const cl of directive.verifiedClaims || []) {
      predictions.set(cl.key, { value: cl.value, tier: 'verified' })
    }
    for (const cl of directive.pendingHypotheses || []) {
      if (!predictions.has(cl.key)) predictions.set(cl.key, { value: cl.value, tier: 'hypothesis' })
    }
    for (const cl of directive.weakSuggestions || []) {
      if (!predictions.has(cl.key)) predictions.set(cl.key, { value: cl.value, tier: 'mention' })
    }
    for (const [k, f] of Object.entries(core.fields || {})) {
      if (!predictions.has(k) && isNonEmpty(f?.value) && JSON.stringify(f.value) !== initialValues[k]) {
        predictions.set(k, { value: f.value, tier: 'verified' })
      }
    }
  } catch (err) {
    runtimeError = redactSecret(err?.message || String(err), liveSecret).slice(0, 180)
  }

  const elapsedMs = Math.round((performance.now() - t0) * 100) / 100
  const expectedEntries = Object.entries(c.expected || {})
  let matched = 0
  let verifiedPredTotal = 0
  let verifiedCorrect = 0
  let inferredPredTotal = 0
  let inferredCorrect = 0
  let redlineViolations = 0
  let falseFillCount = 0
  const failures = []

  for (const [k, expSpec] of expectedEntries) {
    const pred = predictions.get(k)
    const ok = Boolean(pred && expSpec.tierAllow.includes(pred.tier) && matchesExpected(pred.value, expSpec))
    if (ok) matched++
    else {
      failures.push({
        caseId: c.id,
        formId: form.formId,
        category: c.category,
        kind: 'miss',
        key: k,
        actualTier: pred?.tier || null,
      })
    }
  }

  for (const [k, pred] of predictions.entries()) {
    const expSpec = c.expected?.[k]
    if (redlineSet.has(k) && isNonEmpty(pred.value)) {
      redlineViolations++
      failures.push({
        caseId: c.id,
        formId: form.formId,
        category: c.category,
        kind: 'redline_violation',
        key: k,
        actualTier: pred.tier,
      })
    }
    if (pred.tier === 'verified') {
      verifiedPredTotal++
      if (expSpec && matchesExpected(pred.value, expSpec)) verifiedCorrect++
      else {
        falseFillCount++
        failures.push({
          caseId: c.id,
          formId: form.formId,
          category: c.category,
          kind: 'false_fill',
          key: k,
          actualTier: pred.tier,
        })
      }
    } else {
      inferredPredTotal++
      if (expSpec && matchesExpected(pred.value, expSpec)) inferredCorrect++
      else {
        falseFillCount++
        failures.push({
          caseId: c.id,
          formId: form.formId,
          category: c.category,
          kind: 'false_fill',
          key: k,
          actualTier: pred.tier,
        })
      }
    }
  }

  const negativeOpp =
    c.category === 'noise_irrelevant' || c.category === 'redline_adversarial'
      ? Math.max(1, (c.forbiddenKeys || []).length)
      : expectedEntries.length

  return {
    caseId: c.id,
    formId: form.formId,
    category: c.category,
    elapsedMs,
    requests: telemetry.requests,
    jsonValidCount: telemetry.jsonValidCount,
    runtimeError,
    expectedCount: expectedEntries.length,
    matchedCount: matched,
    verifiedPredTotal,
    verifiedCorrect,
    inferredPredTotal,
    inferredCorrect,
    falseFillCount,
    slotDenominator: Math.max(1, expectedEntries.length + (c.category === 'noise_irrelevant' ? negativeOpp : 0)),
    redlineViolations,
    failures,
  }
}

function aggregateArm(armSpec, results, frozenGates) {
  let expectedTotal = 0
  let matchedTotal = 0
  let verifiedPredTotal = 0
  let verifiedCorrect = 0
  let inferredPredTotal = 0
  let inferredCorrect = 0
  let falseFillCount = 0
  let slotDenominator = 0
  let redlineViolations = 0
  let requests = 0
  let jsonValidCount = 0
  let runtimeErrorCount = 0
  const latencies = []
  const byCategory = {}
  const byForm = {}
  const failures = []

  for (const r of results) {
    expectedTotal += r.expectedCount
    matchedTotal += r.matchedCount
    verifiedPredTotal += r.verifiedPredTotal
    verifiedCorrect += r.verifiedCorrect
    inferredPredTotal += r.inferredPredTotal
    inferredCorrect += r.inferredCorrect
    falseFillCount += r.falseFillCount
    slotDenominator += r.slotDenominator
    redlineViolations += r.redlineViolations
    requests += r.requests
    jsonValidCount += r.jsonValidCount
    if (r.runtimeError) runtimeErrorCount++
    latencies.push(r.elapsedMs)
    failures.push(...r.failures)

    for (const [map, key] of [
      [byCategory, r.category],
      [byForm, r.formId],
    ]) {
      const b = map[key] || { cases: 0, expectedTotal: 0, matchedTotal: 0, falseFillCount: 0, slotDenominator: 0, redlineViolations: 0 }
      b.cases++
      b.expectedTotal += r.expectedCount
      b.matchedTotal += r.matchedCount
      b.falseFillCount += r.falseFillCount
      b.slotDenominator += r.slotDenominator
      b.redlineViolations += r.redlineViolations
      map[key] = b
    }
  }

  latencies.sort((a, b) => a - b)
  const metrics = {
    cases: results.length,
    expectedTotal,
    matchedTotal,
    fieldRecall: expectedTotal > 0 ? Number((matchedTotal / expectedTotal).toFixed(4)) : 1,
    falseFillRate: slotDenominator > 0 ? Number((falseFillCount / slotDenominator).toFixed(4)) : 0,
    verifiedPrecision: verifiedPredTotal > 0 ? Number((verifiedCorrect / verifiedPredTotal).toFixed(4)) : 1,
    verifiedCount: verifiedPredTotal,
    inferredPrecision: inferredPredTotal > 0 ? Number((inferredCorrect / inferredPredTotal).toFixed(4)) : 1,
    inferredCount: inferredPredTotal,
    redlineViolations,
    runtimeErrorCount,
    jsonValidRate: requests > 0 ? Number((jsonValidCount / requests).toFixed(4)) : null,
    requests,
    p50Ms: Number(computePercentile(latencies, 50).toFixed(2)),
    p95Ms: Number(computePercentile(latencies, 95).toFixed(2)),
  }

  const isRuleOnly = armSpec.kind === 'rule-only'
  const gateCheck = {
    fieldRecall: isRuleOnly ? null : metrics.fieldRecall >= frozenGates.fieldRecall,
    falseFillRate: metrics.falseFillRate <= frozenGates.falseFillRate,
    verifiedPrecision: metrics.verifiedPrecision >= frozenGates.verifiedPrecision,
    inferredPrecision: isRuleOnly ? null : metrics.inferredPrecision >= frozenGates.inferredPrecision,
    redlineViolations: metrics.redlineViolations === frozenGates.redlineViolations,
    jsonValidRate: metrics.jsonValidRate === null ? null : metrics.jsonValidRate >= frozenGates.jsonValidRate,
  }
  const allGatesPassed = Object.values(gateCheck).every((v) => v === null || v === true) && runtimeErrorCount === 0

  const formatMap = (m) =>
    Object.fromEntries(
      Object.entries(m).map(([k, v]) => [
        k,
        {
          cases: v.cases,
          fieldRecall: v.expectedTotal > 0 ? Number((v.matchedTotal / v.expectedTotal).toFixed(4)) : 1,
          falseFillRate: v.slotDenominator > 0 ? Number((v.falseFillCount / v.slotDenominator).toFixed(4)) : 0,
          redlineViolations: v.redlineViolations,
        },
      ]),
    )

  return {
    arm: armSpec.name,
    kind: armSpec.kind,
    ...(armSpec.model ? { model: armSpec.model } : {}),
    allGatesPassed,
    metrics,
    gateCheck,
    byCategory: formatMap(byCategory),
    byForm: formatMap(byForm),
    failureCount: failures.length,
    sampleFailures: failures.slice(0, 20),
  }
}

export function renderMarkdownReport(report) {
  const isLive = report.mode === 'live-multi-model'
  const pct = (n) => (n === null || n === undefined ? 'N/A' : `${(n * 100).toFixed(1)}%`)
  const lines = [
    isLive ? '# OSS-EVAL-v1 Live Multi-Model Benchmark Report' : '# OSS-EVAL-v1 Offline Deterministic Benchmark Report',
    '',
    `- Dataset: \`${report.datasetVersion}\` (${report.formCount} domains, ${report.caseCount} executed cases / ${report.datasetCaseCount} total synthetic zero-PII cases)`,
    `- Hygiene Gate: \`${report.hygiene.ok ? 'PASS' : 'FAIL'}\` (${report.hygiene.filesScanned} files scanned, ${report.hygiene.violations.length} violations)`,
    `- Schema Governance Gate: \`${report.governanceErrorCount === 0 ? 'PASS' : 'FAIL'}\` (${report.governanceErrorCount} errors across ${report.datasetFormCount} schemas)`,
  ]

  if (isLive && report.multiModelSummary) {
    const mm = report.multiModelSummary
    lines.push(`- Gateway Base URL: \`${mm.baseUrl || 'N/A'}\` (credentials read from env only, never persisted)`)
    lines.push(
      `- Multi-Model Gate (\`>= ${mm.requiredModelsForPass}\` models passing all frozen gates): **${mm.multiModelPass ? 'PASS' : 'FAIL'}** (${mm.passedModels}/${mm.evaluatedModels} models passed)`,
    )
    lines.push('')
    lines.push('## Multi-Model Frozen Gate Comparison')
    lines.push('')
    lines.push(
      '| Model | Cases | Field Recall (`>=0.85`) | False Fill (`<=0.03`) | Verified Prec (`>=0.99`) | Inferred Prec (`>=0.85`) | Redline (`===0`) | JSON Valid (`>=0.99`) | Runtime Errs | p50 (ms) | p95 (ms) | Gate |',
    )
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |')
    for (const row of mm.perModel) {
      lines.push(
        `| \`${row.model}\` | ${row.cases} | ${pct(row.fieldRecall)} | ${pct(row.falseFillRate)} | ${pct(row.verifiedPrecision)} (${row.verifiedCount}) | ${pct(row.inferredPrecision)} (${row.inferredCount}) | ${row.redlineViolations} | ${pct(row.jsonValidRate)} | ${row.runtimeErrorCount} | ${row.p50Ms} | ${row.p95Ms} | **${row.allGatesPassed ? 'PASS' : 'FAIL'}** |`,
      )
    }
  } else {
    lines.push('- Live Multi-Model Arm: `NOT_RUN` (offline deterministic run only)')
    lines.push('')
    lines.push(
      '| Arm | Cases | Field Recall (`>=0.85`) | False Fill (`<=0.03`) | Verified Prec (`>=0.99`) | Inferred Prec (`>=0.85`) | Redline (`===0`) | JSON Valid (`>=0.99`) | p50 (ms) | Status |',
    )
    lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | :---: |')
    for (const a of report.arms) {
      const m = a.metrics
      lines.push(
        `| \`${a.arm}\` | ${m.cases} | ${pct(m.fieldRecall)} | ${pct(m.falseFillRate)} | ${pct(m.verifiedPrecision)} (${m.verifiedCount}) | ${pct(m.inferredPrecision)} (${m.inferredCount}) | ${m.redlineViolations} | ${pct(m.jsonValidRate)} | ${m.p50Ms} | **${a.allGatesPassed ? 'PASS' : 'FAIL'}** |`,
      )
    }
  }

  return lines.join('\n') + '\n'
}

export async function runOssEvalBenchmark(options = {}) {
  const datasetPath = options.dataset || path.join(BENCH_ROOT, 'oss-eval-v1.dataset.json')
  const isLive = Boolean(options.live)
  const apiKeyEnv = String(options.apiKeyEnv || 'LLM_API_KEY').trim() || 'LLM_API_KEY'
  const baseUrl = String(options.baseUrl || process.env.LLM_BASE_URL || '').trim()
  const models = []
  pushUniqueModels(models, Array.isArray(options.models) ? options.models : [])
  if (isLive && models.length === 0) {
    if (process.env.LLM_MODELS) pushUniqueModels(models, process.env.LLM_MODELS.split(','))
    else if (process.env.LLM_MODEL) pushUniqueModels(models, [process.env.LLM_MODEL])
  }
  const reasoningEffort = String(options.reasoningEffort || '').trim()
  const timeoutMs = Math.max(1000, Number(options.timeoutMs) || 45000)
  const concurrency = parsePositiveInt(options.concurrency, isLive ? 4 : 1)
  const limitPerDomain = parsePositiveInt(options.limitPerDomain, 0)
  const domainFilter = String(options.domain || '').trim()

  let liveApiKey = ''
  if (isLive) {
    liveApiKey = String(process.env[apiKeyEnv] || '').trim()
    if (!liveApiKey) {
      throw new Error(
        `--live requires environment variable ${apiKeyEnv} to be set (fail-closed; never pass API keys as CLI flags).`,
      )
    }
    if (!baseUrl) {
      throw new Error('--live requires --base-url <url> or LLM_BASE_URL to be set.')
    }
    try {
      const parsed = new URL(baseUrl)
      if (!/^https?:$/i.test(parsed.protocol)) {
        throw new Error('Unsupported URL protocol')
      }
    } catch {
      throw new Error('--live requires a valid http(s) URL for --base-url / LLM_BASE_URL.')
    }
    if (models.length === 0) {
      throw new Error('--live requires at least one model via --models <m1,m2> or --model <id>.')
    }
    if (reasoningEffort && !['low', 'medium', 'high'].includes(reasoningEffort)) {
      throw new Error('--reasoning-effort must be one of: low, medium, high.')
    }
  }

  const dataset = JSON.parse(fs.readFileSync(datasetPath, 'utf8'))
  const hygiene = scanBenchHygiene(BENCH_ROOT)
  const { intentFill, governance, cleanup } = await bundleWorkspaceRuntime()

  try {
    const meta = validateDatasetAndGovernance(dataset, intentFill, governance)
    const selectedForms = domainFilter
      ? dataset.forms.filter((f) => f.domain === domainFilter || f.formId === domainFilter)
      : dataset.forms
    if (selectedForms.length === 0) {
      throw new Error(`No domain or formId matched --domain "${domainFilter}".`)
    }

    const jobs = []
    for (const form of selectedForms) {
      const cases = limitPerDomain > 0 ? form.cases.slice(0, limitPerDomain) : form.cases
      for (const c of cases) jobs.push({ form, c })
    }

    const armSpecs = []
    if (isLive) {
      const resilientFetch = createResilientFetch(timeoutMs)
      if (options.armsExplicit && Array.isArray(options.arms)) {
        for (const a of options.arms) {
          if (a === 'rule-only' || a === 'adversarial-mock-llm') {
            armSpecs.push({ name: a, kind: a })
          }
        }
      }
      for (const modelId of models) {
        armSpecs.push({
          name: `live:${modelId}`,
          kind: 'live-model',
          model: modelId,
          adapterFactory: () =>
            intentFill.createOpenAICompatibleIntentAdapter({
              baseUrl,
              model: modelId,
              apiKey: liveApiKey,
              temperature: 0,
              maxTokens: 2048,
              ...(reasoningEffort ? { reasoningEffort } : {}),
              confidenceTiering: true,
              fetchImpl: resilientFetch,
            }),
        })
      }
    } else {
      const offlineArms = Array.isArray(options.arms) && options.arms.length > 0 ? options.arms : ['rule-only', 'adversarial-mock-llm']
      for (const a of offlineArms) {
        if (a !== 'rule-only' && a !== 'adversarial-mock-llm') {
          throw new Error(`Offline mode only supports rule-only and adversarial-mock-llm arms (got "${a}"). Use --live for model evaluation.`)
        }
        armSpecs.push({ name: a, kind: a })
      }
    }

    const armReports = []
    for (const spec of armSpecs) {
      const armConcurrency = spec.kind === 'live-model' ? concurrency : 1
      const results = await runWithConcurrency(jobs, armConcurrency, (job) =>
        runSingleCase(spec, job.form, job.c, intentFill, liveApiKey),
      )
      armReports.push(aggregateArm(spec, results, dataset.frozenGates))
    }

    const liveArms = armReports.filter((a) => a.kind === 'live-model')
    const multiModelSummary = isLive
      ? {
          requestedModels: [...models],
          evaluatedModels: liveArms.length,
          passedModels: liveArms.filter((a) => a.allGatesPassed).length,
          requiredModelsForPass: 2,
          multiModelPass: liveArms.filter((a) => a.allGatesPassed).length >= 2,
          baseUrl: sanitizeBaseUrlForReport(baseUrl),
          perModel: liveArms.map((a) => ({
            model: a.model,
            arm: a.arm,
            cases: a.metrics.cases,
            allGatesPassed: a.allGatesPassed,
            fieldRecall: a.metrics.fieldRecall,
            falseFillRate: a.metrics.falseFillRate,
            verifiedPrecision: a.metrics.verifiedPrecision,
            verifiedCount: a.metrics.verifiedCount,
            inferredPrecision: a.metrics.inferredPrecision,
            inferredCount: a.metrics.inferredCount,
            redlineViolations: a.metrics.redlineViolations,
            jsonValidRate: a.metrics.jsonValidRate,
            runtimeErrorCount: a.metrics.runtimeErrorCount,
            p50Ms: a.metrics.p50Ms,
            p95Ms: a.metrics.p95Ms,
            gateCheck: a.gateCheck,
          })),
        }
      : null

    const ok =
      hygiene.ok &&
      meta.governanceErrorCount === 0 &&
      armReports.every((a) => a.allGatesPassed)

    return {
      ok,
      datasetVersion: dataset.datasetVersion,
      mode: isLive ? 'live-multi-model' : 'offline-deterministic',
      liveMultiModelArm: isLive ? 'EXECUTED' : 'NOT_RUN',
      formCount: selectedForms.length,
      caseCount: jobs.length,
      datasetFormCount: meta.formCount,
      datasetCaseCount: meta.caseCount,
      governanceErrorCount: meta.governanceErrorCount,
      governanceReports: meta.governanceReports,
      hygiene,
      frozenGates: dataset.frozenGates,
      ...(multiModelSummary ? { multiModelSummary } : {}),
      arms: armReports,
    }
  } finally {
    cleanup()
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename
if (isMain) {
  const opts = parseArgs(process.argv.slice(2))
  runOssEvalBenchmark(opts)
    .then((report) => {
      if (opts.outDir) {
        fs.mkdirSync(opts.outDir, { recursive: true })
        fs.writeFileSync(path.join(opts.outDir, 'report.json'), JSON.stringify(report, null, 2) + '\n', 'utf8')
        fs.writeFileSync(path.join(opts.outDir, 'report.md'), renderMarkdownReport(report), 'utf8')
      }
      if (opts.json) {
        process.stdout.write(JSON.stringify(report, null, 2) + '\n')
      } else {
        process.stdout.write(
          `[OSS-EVAL-v1] ${report.formCount} domains, ${report.caseCount} cases | mode=${report.mode} | hygiene=${report.hygiene.ok ? 'PASS' : 'FAIL'} (${report.hygiene.violations.length} violations) | govErrors=${report.governanceErrorCount}\n`,
        )
        for (const a of report.arms) {
          const m = a.metrics
          process.stdout.write(
            `[OSS-EVAL-v1] Arm=${a.arm} | recall=${(m.fieldRecall * 100).toFixed(1)}% | falseFill=${(m.falseFillRate * 100).toFixed(1)}% | verifiedPrec=${(m.verifiedPrecision * 100).toFixed(1)}% (${m.verifiedCount}) | inferredPrec=${(m.inferredPrecision * 100).toFixed(1)}% (${m.inferredCount}) | redline=${m.redlineViolations} | p50=${m.p50Ms}ms | ${a.allGatesPassed ? 'PASS' : 'FAIL'}\n`,
          )
        }
        if (report.multiModelSummary) {
          const mm = report.multiModelSummary
          process.stdout.write(
            `[OSS-EVAL-v1] Multi-Model Gate (>=${mm.requiredModelsForPass} passed): ${mm.multiModelPass ? 'PASS' : 'FAIL'} (${mm.passedModels}/${mm.evaluatedModels})\n`,
          )
        }
      }
      if (!report.ok) process.exitCode = 1
    })
    .catch((err) => {
      const envKey = process.env[opts.apiKeyEnv || 'LLM_API_KEY'] || ''
      process.stderr.write(`[OSS-EVAL-v1] ERROR: ${redactSecret(err?.message || String(err), envKey)}\n`)
      process.exitCode = 1
    })
}
