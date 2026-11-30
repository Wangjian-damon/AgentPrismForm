#!/usr/bin/env node
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const VALID_HOSTS = ['antigravity', 'deepseek-harness', 'claude', 'cursor', 'all']

function parse(argv) {
  const out = { host: 'antigravity', scope: 'user', package: path.resolve(__dirname, '..'), persistDir: '', writeMcp: false, dryRun: false, home: os.homedir() }
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i]
    if (k === '--write-mcp') { out.writeMcp = true; continue }
    if (k === '--dry-run') { out.dryRun = true; continue }
    const v = argv[++i]
    if (k === '--host') out.host = v
    else if (k === '--package') out.package = path.resolve(v)
    else if (k === '--persist-dir') out.persistDir = path.resolve(v)
    else if (k === '--scope') out.scope = v
    else if (k === '--home') out.home = path.resolve(v)
    else throw new Error('Usage: --host antigravity|deepseek-harness|claude|cursor|all [--scope user|project] [--write-mcp] [--dry-run] [--persist-dir <dir>]')
  }
  if (!VALID_HOSTS.includes(out.host)) throw new Error('--host must be ' + VALID_HOSTS.join('|'))
  return out
}

function copyTree(src, dest) {
  const stat = fs.statSync(src)
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true })
    for (const e of fs.readdirSync(src)) copyTree(path.join(src, e), path.join(dest, e))
    return
  }
  fs.mkdirSync(path.dirname(dest), { recursive: true })
  fs.copyFileSync(src, dest)
  fs.chmodSync(dest, stat.mode)
}

function resolveInstallRoot(opts) {
  const fromNpx = /[\\/]_npx[\\/]/i.test(opts.package)
  const targetDir = opts.persistDir || (fromNpx ? path.join(opts.home, '.agentprismform/agent-plugin') : '')
  if (!targetDir || path.resolve(targetDir) === path.resolve(opts.package)) {
    return { pkg: opts.package, persisted: false }
  }
  if (!opts.dryRun) {
    fs.rmSync(targetDir, { recursive: true, force: true })
    fs.mkdirSync(targetDir, { recursive: true })
    for (const entry of ['bin', 'preview', 'skills', 'package.json', 'README.md', 'README.zh-CN.md']) {
      const src = path.join(opts.package, entry)
      if (fs.existsSync(src)) copyTree(src, path.join(targetDir, entry))
    }
  }
  return { pkg: targetDir, persisted: true }
}

function expand(h) { return h === 'all' ? ['antigravity', 'deepseek-harness', 'claude', 'cursor'] : [h] }
function skillRoot(h, s, home) {
  const base = s === 'user' ? home : process.cwd()
  if (h === 'antigravity') return path.join(base, '.agents/skills')
  if (h === 'deepseek-harness') return path.join(base, '.dsh/skills')
  if (h === 'claude') return path.join(base, '.claude/skills')
  return path.join(base, '.cursor/skills')
}
function mcpPath(h, s, home) {
  if (h === 'antigravity') return path.join(home, '.gemini/config/mcp_config.json')
  if (h === 'deepseek-harness') return path.join(home, '.dsh/mcp.json')
  if (h === 'claude') return s === 'project' ? path.resolve('.mcp.json') : path.join(home, '.claude.json')
  return s === 'project' ? path.resolve('.cursor/mcp.json') : path.join(home, '.cursor/mcp.json')
}

function main() {
  const opts = parse(process.argv.slice(2))
  const { pkg, persisted } = resolveInstallRoot(opts)
  const mcp = path.join(pkg, 'bin/form-agent-mcp.cjs')
  const entry = { command: 'node', args: [mcp], env: { FORM_AGENT_HOME: pkg } }
  const links = []
  const mcpConfigs = []
  for (const h of expand(opts.host)) {
    const dest = path.join(skillRoot(h, opts.scope, opts.home), 'form-schema-author')
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      try { fs.rmSync(dest, { recursive: true, force: true }) } catch (_) {}
      fs.symlinkSync(path.join(pkg, 'skills/form-schema-author'), dest, 'dir')
    }
    links.push({ host: h, link: dest })
    const mp = mcpPath(h, opts.scope, opts.home)
    if (opts.writeMcp && !opts.dryRun) {
      const prev = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8') || '{}') : {}
      fs.mkdirSync(path.dirname(mp), { recursive: true })
      fs.writeFileSync(mp, JSON.stringify({ ...prev, mcpServers: { ...(prev.mcpServers || {}), 'form-schema-agent': entry } }, null, 2) + '\n')
      if (h === 'deepseek-harness') {
        const block = [
          '- id: mcp-form-schema-agent',
          '  name: "@deepseek-ai/dsh-mcp-client"',
          '  config:',
          '    serverName: form-schema-agent',
          '    transport: stdio',
          '    command: node',
          '    args:',
          '      - ' + JSON.stringify(mcp),
          '    env:',
          '      FORM_AGENT_HOME: ' + JSON.stringify(pkg),
          '',
        ].join('\n')
        for (const prof of ['desktop', 'web']) {
          const patchFile = path.join(opts.home, '.dsh/profiles', prof, 'cordis.patch.yml')
          if (!fs.existsSync(patchFile)) continue
          const raw = fs.readFileSync(patchFile, 'utf8')
          const hasEntry = /(?:^|\n)\s*-\s*id:\s*mcp-form-schema-agent\b/.test(raw)
          if (!hasEntry) {
            fs.writeFileSync(patchFile, (raw.endsWith('\n') ? raw : raw + '\n') + block, 'utf8')
          }
          mcpConfigs.push({ host: h, profile: prof, path: patchFile, written: !hasEntry, alreadyPresent: hasEntry })
        }
      }
    }
    mcpConfigs.push({ host: h, path: mp, written: Boolean(opts.writeMcp && !opts.dryRun) })
  }
  process.stdout.write(JSON.stringify({ ok: true, installRoot: pkg, persisted, links, mcpConfigs, mcpSnippet: { mcpServers: { 'form-schema-agent': entry } } }, null, 2) + '\n')
}
main()
