#!/usr/bin/env node
/**
 * AgentPrismForm — Zero-Key Agent-Native Intake & Sovereign Redline Demo
 *
 * Self-contained end-to-end demonstration over stdio JSON-RPC 2.0 MCP Server:
 * 1. Verifies default compact 8-tool MCP profile + --profile full (28-tool) compatibility.
 * 2. Starts a deterministic FormCore intake session with an inline FormSchema (zero temp files).
 * 3. Fills non-sensitive fields from natural language via 1ms deterministic Fast-Path
 *    (zero external API keys, zero network calls) and triggers FormCore BFS conditional reveal.
 * 4. Demonstrates Sovereign Redline blocking (FORBIDDEN_FIELD) on agreement & signature fields,
 *    and CRITICAL PII confirmation holding on work_email.
 * 5. Proves fail-closed finalization blocks before human confirmation and sovereign sign-off.
 * 6. Performs explicit human PII confirmation + sovereign sign-off and finalizes into a
 *    verified SubmissionEnvelope with automatic on-disk PII scrubbing.
 *
 * Usage:
 *   node examples/agent-native-intake-demo.mjs
 *   node examples/agent-native-intake-demo.mjs --json
 */
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const jsonMode = process.argv.includes('--json')

function resolveMcpServerPath() {
  const candidates = [
    path.resolve(__dirname, '../packages/agent-plugin/bin/form-agent-mcp.cjs'),
    path.resolve(__dirname, '../bin/form-agent-mcp.cjs'),
    path.resolve(__dirname, '../src/mcp-server.cjs'),
  ]
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate
  }
  throw new Error(`Unable to locate form-agent MCP server. Checked: ${candidates.join(', ')}`)
}

function callMcpBatch(mcpServerPath, requests, { dataDir, extraArgs = [] } = {}) {
  const cleanEnv = { ...process.env }
  // Explicitly clear external model API keys to prove 100% zero-key local execution
  delete cleanEnv.OPENAI_API_KEY
  delete cleanEnv.ANTHROPIC_API_KEY
  delete cleanEnv.DEEPSEEK_API_KEY
  delete cleanEnv.GEMINI_API_KEY
  cleanEnv.FORM_SCHEMA_AGENT_DATA_DIR = dataDir

  const payload = requests.map((req) => JSON.stringify(req)).join('\n') + '\n'
  const proc = spawnSync(process.execPath, [mcpServerPath, ...extraArgs], {
    input: payload,
    encoding: 'utf8',
    env: cleanEnv,
    maxBuffer: 10 * 1024 * 1024,
  })
  if (proc.status !== 0) {
    throw new Error(`MCP server exited with code ${proc.status}: ${proc.stderr || proc.stdout}`)
  }
  const lines = proc.stdout
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line))
  assert.equal(lines.length, requests.length, `Expected ${requests.length} JSON-RPC responses, got ${lines.length}`)
  return lines
}

function unwrapToolResult(rpcResponse, label) {
  assert.equal(rpcResponse.error, undefined, `${label}: unexpected JSON-RPC error`)
  assert.equal(rpcResponse.result?.isError, false, `${label}: tool returned error: ${rpcResponse.result?.content?.[0]?.text}`)
  return JSON.parse(rpcResponse.result.content[0].text)
}

const DEMO_SCHEMA = {
  version: '1.0.0',
  title: 'Open-Source Developer Workshop Registration',
  description: 'Zero-key Agent-Native intake demo with conditional BFS reveal and sovereign redlines.',
  storageKey: 'apf_workshop_registration_demo',
  apis: [],
  groups: [
    {
      key: 'g_attendee',
      title: 'Attendee Profile',
      items: [
        {
          key: 'full_name',
          type: 'input',
          label: 'Full Name',
          required: true,
          rules: [{ type: 'required', message: 'Please enter your full name' }],
        },
        {
          key: 'participation_mode',
          type: 'radioGroup',
          label: 'Participation Mode',
          required: true,
          initOptions: [
            { code: 'solo', name: 'Solo' },
            { code: 'team', name: 'Team' },
          ],
          relations: [
            {
              target: 'team_size',
              effect: 'visible',
              type: 'local',
              logic: "value === 'team'",
            },
          ],
        },
        {
          key: 'team_size',
          type: 'stepper',
          label: 'Team Size',
          required: true,
          visible: false,
          props: { min: 2, max: 6 },
        },
        {
          key: 'work_email',
          type: 'input',
          label: 'Work Email',
          required: true,
          rules: [
            { type: 'required', message: 'Please enter a work email' },
            {
              type: 'regex',
              regex: '^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$',
              message: 'Please enter a valid email address',
            },
          ],
        },
      ],
    },
    {
      key: 'g_sovereign',
      title: 'Human Sovereign Sign-Off',
      items: [
        {
          key: 'terms_agreed',
          type: 'agreement',
          label: 'Workshop Code of Conduct & Privacy Agreement',
          required: true,
        },
        {
          key: 'applicant_signature',
          type: 'signature',
          label: 'Attendee Handwritten Signature',
          required: true,
        },
      ],
    },
  ],
}

export function runDemo() {
  const mcpServerPath = resolveMcpServerPath()
  const tmpDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'apf-agent-native-demo-'))

  try {
    // Step 1: Verify compact default (8 tools) and --profile full (28 tools) over stdio MCP
    const compactHandshake = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      ],
      { dataDir: tmpDataDir },
    )
    const compactTools = compactHandshake[1].result.tools.map((t) => t.name)
    assert.equal(compactTools.length, 8, `Expected 8 compact MCP tools, got ${compactTools.length}`)
    assert.ok(compactTools.includes('form_intake'), 'Compact profile must expose form_intake')

    const fullHandshake = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        { jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} },
      ],
      { dataDir: tmpDataDir, extraArgs: ['--profile', 'full'] },
    )
    const fullToolCount = fullHandshake[1].result.tools.length
    assert.equal(fullToolCount, 28, `Expected 28 full-profile MCP tools, got ${fullToolCount}`)

    // Step 2: Start an inline intake session (zero external API keys, zero temp schema file)
    const startBatch = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'start',
              schema: DEMO_SCHEMA,
              locale: 'en-US',
              reviewCritical: true,
              protectOverwrite: true,
              sessionId: 'demo_workshop_intake',
            },
          },
        },
      ],
      { dataDir: tmpDataDir },
    )
    const started = unwrapToolResult(startBatch[1], 'form_intake(start)')
    assert.equal(started.status, 'started')
    const sessionId = started.sessionId
    const forbiddenAtStart = started.activeContextSlice.forbiddenFields.map((f) => f.key)
    assert.deepEqual(forbiddenAtStart, ['terms_agreed', 'applicant_signature'])

    // Step 3: Natural language turns via 1ms deterministic Fast-Path (useLocalSlm: false -> 0 keys, 0 network)
    const nlBatch = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'turn',
              sessionId,
              text: 'Team',
              useLocalSlm: false,
            },
          },
        },
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'turn',
              sessionId,
              text: '3',
              useLocalSlm: false,
            },
          },
        },
      ],
      { dataDir: tmpDataDir },
    )
    const nlTurn1 = unwrapToolResult(nlBatch[1], 'form_intake(turn:Team)')
    assert.equal(nlTurn1.route, 'fast-path')
    assert.deepEqual(nlTurn1.applied.map((a) => a.key), ['participation_mode'])
    assert.ok(
      nlTurn1.activeContextSlice.extractableFields.some((f) => f.key === 'team_size' && f.visible),
      'FormCore BFS relation should reveal team_size after participation_mode=team',
    )

    const nlTurn2 = unwrapToolResult(nlBatch[2], 'form_intake(turn:3)')
    assert.equal(nlTurn2.route, 'fast-path')
    assert.deepEqual(nlTurn2.applied.map((a) => a.key), ['team_size'])
    assert.equal(nlTurn2.applied[0].value, 3)

    // Step 4: Agent structured patch fills non-sensitive name, queues CRITICAL PII email for confirmation,
    // and attempts to auto-fill sovereign agreement + signature -> MUST be hard-blocked!
    const agentTurnBatch = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'turn',
              sessionId,
              patch: {
                full_name: 'Alex Chen',
                work_email: 'alex.chen@example.test',
                terms_agreed: true,
                applicant_signature: 'AGENT_FORGED_SIGNATURE',
              },
            },
          },
        },
        // Premature finalize #1: blocked by pending PII confirmation + sovereign sign-off
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: { action: 'finalize', sessionId },
          },
        },
      ],
      { dataDir: tmpDataDir },
    )
    const agentTurn = unwrapToolResult(agentTurnBatch[1], 'form_intake(turn:patch)')
    assert.equal(agentTurn.route, 'agent-patch')
    assert.deepEqual(agentTurn.applied.map((a) => a.key), ['full_name'])
    assert.deepEqual(agentTurn.pendingConfirm.map((p) => p.key), ['work_email'])
    assert.equal(agentTurn.pendingConfirm[0].risk, 'CRITICAL')
    const rejectedByKey = Object.fromEntries(agentTurn.rejected.map((r) => [r.key, r.code]))
    assert.equal(rejectedByKey.terms_agreed, 'FORBIDDEN_FIELD')
    assert.equal(rejectedByKey.applicant_signature, 'FORBIDDEN_FIELD')

    const blockedBeforeConfirm = unwrapToolResult(agentTurnBatch[2], 'form_intake(finalize:premature-1)')
    assert.equal(blockedBeforeConfirm.status, 'blocked')

    // Step 5: Explicit human confirmation of sensitive PII, verify finalize is STILL blocked until sovereign sign-off,
    // then finalize with explicit human sovereign manualValues
    const confirmAndFinalizeBatch = callMcpBatch(
      mcpServerPath,
      [
        { jsonrpc: '2.0', id: 1, method: 'initialize', params: {} },
        {
          jsonrpc: '2.0',
          id: 2,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'confirm',
              sessionId,
              confirmKeys: ['work_email'],
            },
          },
        },
        // Premature finalize #2: PII confirmed, but sovereign agreement + signature still incomplete -> MUST stay blocked
        {
          jsonrpc: '2.0',
          id: 3,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: { action: 'finalize', sessionId },
          },
        },
        // Sovereign human sign-off -> fail-closed FormCore validation passes and seals payload
        {
          jsonrpc: '2.0',
          id: 4,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: {
              action: 'finalize',
              sessionId,
              manualValues: {
                terms_agreed: true,
                applicant_signature: 'sig:human-verified-alex-chen',
              },
            },
          },
        },
        // Read-only PII-masked status check after finalization
        {
          jsonrpc: '2.0',
          id: 5,
          method: 'tools/call',
          params: {
            name: 'form_intake',
            arguments: { action: 'status', sessionId, maskPii: true },
          },
        },
      ],
      { dataDir: tmpDataDir },
    )
    const confirmed = unwrapToolResult(confirmAndFinalizeBatch[1], 'form_intake(confirm)')
    assert.equal(confirmed.status, 'confirmed')
    assert.deepEqual(confirmed.pendingConfirm, [])
    assert.equal(confirmed.handoffRecommended, true)
    assert.deepEqual(
      confirmed.readiness.manualOnlyPending.map((m) => m.key),
      ['terms_agreed', 'applicant_signature'],
    )

    const blockedBeforeSovereign = unwrapToolResult(confirmAndFinalizeBatch[2], 'form_intake(finalize:premature-2)')
    assert.equal(blockedBeforeSovereign.status, 'blocked')

    const finalized = unwrapToolResult(confirmAndFinalizeBatch[3], 'form_intake(finalize:sovereign)')
    assert.equal(finalized.status, 'finalized')
    assert.deepEqual(finalized.submission.data, {
      full_name: 'Alex Chen',
      participation_mode: 'team',
      team_size: 3,
      work_email: 'alex.chen@example.test',
      terms_agreed: true,
      applicant_signature: 'sig:human-verified-alex-chen',
    })

    const maskedEmailSummary = finalized.readableSummary.find((item) => item.key === 'work_email')
    assert.ok(maskedEmailSummary, 'Expected work_email in readableSummary')
    assert.notEqual(maskedEmailSummary.displayValue, 'alex.chen@example.test')
    assert.ok(maskedEmailSummary.displayValue.includes('***'), `Expected masked email, got ${maskedEmailSummary.displayValue}`)

    const statusAfter = unwrapToolResult(confirmAndFinalizeBatch[4], 'form_intake(status)')
    assert.equal(statusAfter.status, 'finalized')

    // Verify persisted session scrubbed raw PII on disk
    const sessionDiskPath = path.join(tmpDataDir, 'intake-sessions', `${sessionId}.json`)
    const persisted = JSON.parse(fs.readFileSync(sessionDiskPath, 'utf8'))
    assert.notEqual(persisted.values.work_email, 'alex.chen@example.test', 'Disk session must mask PII after finalization')
    assert.deepEqual(persisted.rawUtterances, [], 'Disk session must clear raw utterances after finalization')

    return {
      ok: true,
      zeroApiKeys: true,
      mcpProfiles: {
        compactToolCount: compactTools.length,
        compactTools,
        fullToolCount,
      },
      sessionId,
      fastPathTurns: [
        { input: 'Team', route: nlTurn1.route, applied: nlTurn1.applied.map((a) => `${a.key}=${a.value}`), revealedField: 'team_size' },
        { input: '3', route: nlTurn2.route, applied: nlTurn2.applied.map((a) => `${a.key}=${a.value}`) },
      ],
      sovereignGuardrails: {
        pendingPiiHeld: agentTurn.pendingConfirm.map((p) => ({ key: p.key, risk: p.risk })),
        redlineRejected: agentTurn.rejected.map((r) => ({ key: r.key, code: r.code })),
        blockedBeforeConfirmStatus: blockedBeforeConfirm.status,
        blockedBeforeSovereignSignoffStatus: blockedBeforeSovereign.status,
        handoffRecommendedAfterPiiConfirm: confirmed.handoffRecommended,
      },
      finalized: {
        status: finalized.status,
        submissionId: finalized.submission.submissionId,
        storageKey: finalized.submission.storageKey,
        payload: finalized.submission.data,
        maskedEmailDisplay: maskedEmailSummary.displayValue,
        diskPiiScrubbed: persisted.values.work_email !== 'alex.chen@example.test',
      },
    }
  } finally {
    fs.rmSync(tmpDataDir, { recursive: true, force: true })
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const report = runDemo()
  if (jsonMode) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n')
  } else {
    process.stdout.write(
      [
        '=== AgentPrismForm Zero-Key Agent-Native Intake Demo ===',
        `1. MCP Profiles      : compact=${report.mcpProfiles.compactToolCount} tools (default), --profile full=${report.mcpProfiles.fullToolCount} tools`,
        `2. Fast-Path NL #1   : "Team" -> ${report.fastPathTurns[0].applied.join(', ')} (route=${report.fastPathTurns[0].route}, BFS revealed team_size)`,
        `3. Fast-Path NL #2   : "3"    -> ${report.fastPathTurns[1].applied.join(', ')} (route=${report.fastPathTurns[1].route})`,
        `4. PII Held          : ${report.sovereignGuardrails.pendingPiiHeld.map((p) => `${p.key} [${p.risk}]`).join(', ')}`,
        `5. Redline Blocked   : ${report.sovereignGuardrails.redlineRejected.map((r) => `${r.key} (${r.code})`).join(', ')}`,
        `6. Fail-Closed Gates : pre-confirm=${report.sovereignGuardrails.blockedBeforeConfirmStatus}, pre-signoff=${report.sovereignGuardrails.blockedBeforeSovereignSignoffStatus}`,
        `7. Finalized Payload : status=${report.finalized.status}, submissionId=${report.finalized.submissionId}`,
        `   Verified Data     : ${JSON.stringify(report.finalized.payload)}`,
        `   Masked Summary    : work_email=${report.finalized.maskedEmailDisplay} (diskPiiScrubbed=${report.finalized.diskPiiScrubbed})`,
      ].join('\n') + '\n',
    )
  }
}
