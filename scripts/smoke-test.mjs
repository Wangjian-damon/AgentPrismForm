#!/usr/bin/env node
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const require = createRequire(import.meta.url)

// 1. Verify required prebuilt dist artifacts & browser zero-Node hygiene
const requiredFiles = [
  'packages/core/dist/index.js',
  'packages/core/dist/index.mjs',
  'packages/core/dist/index.d.ts',
  'packages/intent-fill/dist/index.js',
  'packages/intent-fill/dist/index.mjs',
  'packages/intent-fill/dist/index.d.ts',
  'packages/intent-fill/dist/browser.js',
  'packages/intent-fill/dist/browser.mjs',
  'packages/intent-fill/dist/browser.d.ts',
  'packages/intent-fill/dist/ui.mjs',
  'packages/intent-fill/dist/ui.browser.js',
  'packages/intent-fill/dist/providers/index.mjs',
  'packages/intent-fill/dist/server/index.mjs',
  'packages/agent-plugin/bin/form-agent.cjs',
  'packages/agent-plugin/bin/form-agent-mcp.cjs',
  'packages/agent-plugin/preview/mcp-app-preview.html',
  'docs/playground/index.html',
  'docs/BENCHMARKS.md',
  'docs/BENCHMARKS.zh-CN.md',
  'docs/quickstart-agent-native.md',
  'docs/design-partner-playbook.md',
  'examples/agent-native-intake-demo.mjs',
  'examples/shadcn-zod-headless/ShadcnZodIntakeForm.tsx',
  'packages/agent-plugin/examples/agent-native-intake-demo.mjs',
  'benchmarks/oss-eval-v1/PROTOCOL.md',
  'benchmarks/oss-eval-v1/oss-eval-v1.dataset.json',
  'benchmarks/oss-eval-v1/run-oss-eval.mjs',
  'benchmarks/oss-eval-v1/lib/schema-governance.cjs',
  'server.json',
  '.github/ISSUE_TEMPLATE/bug_report.yml',
  '.github/ISSUE_TEMPLATE/feature_request.yml',
  '.github/ISSUE_TEMPLATE/config.yml',
]
for (const rel of requiredFiles) {
  assert.ok(fs.existsSync(path.join(root, rel)), `Missing artifact: ${rel}`)
}
for (const browserRel of [
  'packages/intent-fill/dist/browser.mjs',
  'packages/intent-fill/dist/ui.browser.js',
  'packages/intent-fill/dist/providers/index.mjs',
]) {
  const code = fs.readFileSync(path.join(root, browserRel), 'utf8')
  assert.doesNotMatch(code, /node:/, `Browser bundle must not import node: builtins (${browserRel})`)
}

// 2. Verify FormCore + Standard JSON Schema (fromJsonSchema)
const core = require(path.join(root, 'packages/core'))
const schema = core.fromJsonSchema({
  type: 'object',
  title: 'Smoke Check',
  required: ['email'],
  properties: {
    email: { type: 'string', format: 'email', title: 'Work Email' },
  },
})
assert.ok(schema.groups.length > 0, 'fromJsonSchema should produce groups')
const mem = new Map()
const fc = new core.FormCore(schema, {
  get: (k) => mem.get(k),
  set: (k, v) => mem.set(k, v),
  remove: (k) => mem.delete(k),
})
await fc.init({})
assert.equal(fc.validateAll(), false, 'Missing required email should fail validation')
fc.setControlData('email', 'dev@example.com')
assert.equal(fc.validateAll(), true, 'Valid email should pass validation')
assert.equal(fc.collectFormData().email, 'dev@example.com')

// 3. Verify Intent-Fill exports, Domain Plugin SPI, Headless Bridge & Templates
const intentFill = require(path.join(root, 'packages/intent-fill'))
assert.equal(typeof intentFill.IntentFillSession, 'function')
assert.equal(typeof intentFill.CognitiveIntakeSession, 'function')
assert.equal(typeof intentFill.createFormCoreIntakeBridge, 'function')
assert.equal(typeof intentFill.createIntakeController, 'function')
{
  const spiSchema = {
    version: '2.0',
    title: 'SPI Smoke',
    groups: [{
      key: 'g1',
      title: 'Main',
      items: [
        { key: 'role', type: 'select', label: 'Role', required: true, initOptions: [] },
        { key: 'ext_auth', type: 'input', label: 'Auth', required: true, props: { taskType: 'external_auth' } },
      ],
    }],
  }
  const spiCore = new core.FormCore(JSON.parse(JSON.stringify(spiSchema)), {
    get: () => undefined,
    set: () => {},
    remove: () => {},
  })
  await spiCore.init({})
  const bridge = intentFill.createFormCoreIntakeBridge({
    schema: spiSchema,
    core: spiCore,
    adapter: { name: 'smoke', async extract() { return { patch: { role: 'eng', ext_auth: 'BLOCKED' }, mentions: {}, elapsedMs: 1 } } },
    plugins: [{
      id: 'smoke-domain',
      classifyFieldPolicy: (it) => (it.props?.taskType ? 'forbidden' : undefined),
      optionsProvider: { id: 'smoke-opts', resolveOptions: async () => [{ code: 'eng', name: 'Engineer' }] },
    }],
  })
  await bridge.ingestText('Role is Engineer')
  assert.equal(spiCore.fields.role.value, 'eng', 'RemoteOptionsProvider should unlock select extraction')
  assert.ok(!spiCore.fields.ext_auth.value, 'Plugin classifyFieldPolicy should block forbidden task field')
  await bridge.completeSovereignAction('ext_auth', { ok: true }, { receiptId: 'rcpt_smoke' })
  const fin = await bridge.finalizeAsync()
  assert.equal(fin.ok, true, 'completeSovereignAction + finalizeAsync should succeed')
  bridge.dispose()
}
const templates = require(path.join(root, 'packages/templates'))
assert.ok(templates.listIndustryTemplates().length >= 5)

// 4. Verify Agent Plugin CLI + 28-tool MCP Server
const cli = path.join(root, 'packages/agent-plugin/bin/form-agent.cjs')
const mcp = path.join(root, 'packages/agent-plugin/bin/form-agent-mcp.cjs')
const desc = spawnSync(process.execPath, [cli, 'describe'], { encoding: 'utf8' })
assert.equal(desc.status, 0, desc.stderr)
assert.equal(JSON.parse(desc.stdout).ok, true)

const mcpList = spawnSync(
  process.execPath,
  [mcp],
  {
    input:
      '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n',
    encoding: 'utf8',
  },
)
assert.equal(mcpList.status, 0, mcpList.stderr)
const listResp = mcpList.stdout
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line))
  .find((msg) => msg.id === 2)
assert.ok(listResp && Array.isArray(listResp.result?.tools), 'MCP tools/list should return tools')
assert.equal(listResp.result.tools.length, 8, 'MCP server default compact profile should expose 8 cohesive tools')

const mcpFullList = spawnSync(
  process.execPath,
  [mcp, '--profile', 'full'],
  {
    input:
      '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n',
    encoding: 'utf8',
  },
)
assert.equal(mcpFullList.status, 0, mcpFullList.stderr)
const fullListResp = mcpFullList.stdout
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line))
  .find((msg) => msg.id === 2)
assert.equal(fullListResp?.result?.tools?.length, 28, 'MCP server --profile full should expose all 28 legacy tools')

// 4b. Verify primary CLI "mcp" subcommand & Official MCP Registry server.json manifest
const cliMcpList = spawnSync(
  process.execPath,
  [cli, 'mcp'],
  {
    input:
      '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{}}\n' +
      '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}\n',
    encoding: 'utf8',
  },
)
assert.equal(cliMcpList.status, 0, cliMcpList.stderr)
const cliMcpResp = cliMcpList.stdout
  .trim()
  .split(/\r?\n/)
  .map((line) => JSON.parse(line))
  .find((msg) => msg.id === 2)
assert.equal(cliMcpResp?.result?.tools?.length, 8, 'CLI mcp subcommand default compact profile should expose 8 tools')

const serverJson = JSON.parse(fs.readFileSync(path.join(root, 'server.json'), 'utf8'))
const pluginPkg = JSON.parse(fs.readFileSync(path.join(root, 'packages/agent-plugin/package.json'), 'utf8'))
assert.equal(serverJson.name, pluginPkg.mcpName, 'server.json name must match packages/agent-plugin mcpName')
assert.equal(serverJson.version, pluginPkg.version, 'server.json version must match agent-plugin version')
assert.ok(serverJson.description.length > 0 && serverJson.description.length <= 100, 'server.json description must be <= 100 chars')
assert.equal(serverJson.packages?.[0]?.registryType, 'npm')
assert.equal(serverJson.packages?.[0]?.identifier, pluginPkg.name)
assert.equal(serverJson.packages?.[0]?.transport?.type, 'stdio')
assert.equal(serverJson.packages?.[0]?.packageArguments?.[0]?.value, 'mcp')

// 5. Verify self-host server syntax, zero-key Agent-Native demo & offline OSS-EVAL-v1 benchmark
const syntaxCheck = spawnSync(process.execPath, ['--check', path.join(root, 'examples/self-host-node-docker/server.mjs')], { encoding: 'utf8' })
assert.equal(syntaxCheck.status, 0, syntaxCheck.stderr)

const demoRun = spawnSync(process.execPath, [path.join(root, 'examples/agent-native-intake-demo.mjs'), '--json'], { encoding: 'utf8' })
assert.equal(demoRun.status, 0, demoRun.stdout + demoRun.stderr)
const demoReport = JSON.parse(demoRun.stdout)
assert.equal(demoReport.ok, true, 'Agent-Native intake demo should pass')
assert.equal(demoReport.mcpProfiles.compactToolCount, 8)
assert.equal(demoReport.mcpProfiles.fullToolCount, 28)
assert.equal(demoReport.finalized.status, 'finalized')

const benchRun = spawnSync(process.execPath, [path.join(root, 'benchmarks/oss-eval-v1/run-oss-eval.mjs'), '--json'], { encoding: 'utf8' })
assert.equal(benchRun.status, 0, benchRun.stdout + benchRun.stderr)
const benchReport = JSON.parse(benchRun.stdout)
assert.equal(benchReport.hygiene.ok, true, 'OSS-EVAL-v1 hygiene should pass with 0 violations')
assert.equal(benchReport.governanceErrorCount, 0, 'OSS-EVAL-v1 schemas should have 0 governance errors')
assert.equal(benchReport.caseCount, 72)

console.log('AgentPrismForm core smoke tests passed (4 packages, 8 core / 28 full MCP tools, FormCore + JSON Schema + Intent-Fill + Agent-Native demo + OSS-EVAL-v1).')
