#!/usr/bin/env node
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const VALID_HOSTS = ['antigravity', 'claude', 'deepseek-harness', 'hermes', 'cursor', 'all']
const PLUGIN_NAME = 'agentprismform'
const PLUGIN_VERSION = '2.7.0'
const FALLBACK_LOGO = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128" fill="none"><rect x="12" y="12" width="104" height="104" rx="24" fill="#1E3A8A"/><path d="M36 33C36 29.6863 38.6863 27 42 27H71L92 48V95C92 98.3137 89.3137 101 86 101H42C38.6863 101 36 98.3137 36 95V33Z" fill="#FFFFFF"/><path d="M71 27L92 48H77C73.6863 48 71 45.3137 71 42V27Z" fill="#38BDF8"/><rect x="46" y="55" width="36" height="6" rx="3" fill="#1E3A8A"/><rect x="46" y="68" width="24" height="6" rx="3" fill="#2563EB"/><path d="M74 79.5L78.5 84L87 74.5" stroke="#0F766E" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round"/></svg>\n'

function parse(argv) {
  const out = { host: 'antigravity', scope: 'user', package: path.resolve(__dirname, '..'), persistDir: '', writeMcp: false, dryRun: false, legacyAntigravity: false, home: os.homedir() }
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i]
    if (k === '--write-mcp') { out.writeMcp = true; continue }
    if (k === '--dry-run') { out.dryRun = true; continue }
    if (k === '--legacy-antigravity') { out.legacyAntigravity = true; continue }
    const v = argv[++i]
    if (k === '--host') out.host = v
    else if (k === '--package') out.package = path.resolve(v)
    else if (k === '--persist-dir') out.persistDir = path.resolve(v)
    else if (k === '--scope') out.scope = v
    else if (k === '--home') out.home = path.resolve(v)
    else throw new Error('Usage: --host antigravity|claude|deepseek-harness|hermes|cursor|all [--scope user|project] [--write-mcp] [--dry-run] [--persist-dir <dir>] [--legacy-antigravity]')
  }
  if (!VALID_HOSTS.includes(out.host)) throw new Error('--host must be ' + VALID_HOSTS.join('|'))
  return out
}

function copyTree(src, dest) {
  const stat = fs.statSync(src)
  if (stat.isDirectory()) {
    fs.mkdirSync(dest, { recursive: true })
    for (const e of fs.readdirSync(src)) {
      if (e === '.DS_Store') continue
      copyTree(path.join(src, e), path.join(dest, e))
    }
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
    for (const entry of ['assets', 'bin', 'preview', 'skills', 'package.json', 'README.md', 'README.zh-CN.md']) {
      const src = path.join(opts.package, entry)
      if (fs.existsSync(src)) copyTree(src, path.join(targetDir, entry))
    }
  }
  return { pkg: targetDir, persisted: true }
}

function expand(h) { return h === 'all' ? ['antigravity', 'claude', 'deepseek-harness', 'hermes', 'cursor'] : [h] }
function skillRoot(h, s, home) {
  const base = s === 'user' ? home : process.cwd()
  if (h === 'antigravity') return path.join(base, '.agents/skills')
  if (h === 'deepseek-harness') return path.join(base, '.dsh/skills')
  if (h === 'claude') return path.join(base, '.claude/skills')
  if (h === 'hermes') return path.join(base, '.hermes/skills')
  return path.join(base, '.cursor/skills')
}
function mcpPath(h, s, home) {
  if (h === 'antigravity') return path.join(home, '.gemini/config/mcp_config.json')
  if (h === 'deepseek-harness') return path.join(home, '.dsh/mcp.json')
  if (h === 'claude') return s === 'project' ? path.resolve('.mcp.json') : path.join(home, '.claude.json')
  if (h === 'hermes') return s === 'project' ? path.resolve('.hermes/config.yaml') : path.join(home, '.hermes/config.yaml')
  return s === 'project' ? path.resolve('.cursor/mcp.json') : path.join(home, '.cursor/mcp.json')
}

function installAntigravityPlugin(pkg, scope, home, dryRun) {
  const pluginDir = scope === 'project' ? path.resolve('.agents/plugins', PLUGIN_NAME) : path.join(home, '.gemini/config/plugins', PLUGIN_NAME)
  const manifestPath = path.join(pluginDir, 'plugin.json')
  const pluginMcpPath = path.join(pluginDir, 'mcp_config.json')
  if (!dryRun) {
    fs.rmSync(pluginDir, { recursive: true, force: true })
    fs.mkdirSync(pluginDir, { recursive: true })
    for (const entry of ['bin', 'preview', 'skills', 'README.md', 'README.zh-CN.md']) {
      const src = path.join(pkg, entry)
      if (fs.existsSync(src)) copyTree(src, path.join(pluginDir, entry))
    }
    fs.mkdirSync(path.join(pluginDir, 'assets'), { recursive: true })
    const srcLogo = path.join(pkg, 'assets/logo.svg')
    if (fs.existsSync(srcLogo)) fs.copyFileSync(srcLogo, path.join(pluginDir, 'assets/logo.svg'))
    else fs.writeFileSync(path.join(pluginDir, 'assets/logo.svg'), FALLBACK_LOGO, 'utf8')
    fs.writeFileSync(manifestPath, JSON.stringify({
      name: PLUGIN_NAME,
      displayName: 'AgentPrismForm',
      description: '自然语言生成、编辑、无头自测与多端受控预览表单（Web 单/双列 & 移动端），内置 6 套受控皮肤与纯 FormSchema / Bundle 导出。',
      version: PLUGIN_VERSION,
      logo: 'assets/logo.svg',
      author: 'AgentPrismForm',
      suggestedPrompts: [
        '帮我根据需求建一张兼顾 Web 端和移动端的表单，并打开内嵌预览',
        '帮我切换表单皮肤、容器或布局（单列/双列/分步/单题聚焦），并导出纯 FormSchema JSON',
        '对当前表单执行 FormCore 校验与联动无头自测，并生成数据契约与离线 HTML',
      ],
    }, null, 2) + '\n', 'utf8')
    fs.writeFileSync(pluginMcpPath, JSON.stringify({
      mcpServers: {
        'form-agent': {
          command: 'node',
          args: ['${PLUGIN_ROOT}/bin/form-agent-mcp.cjs'],
          env: {
            FORM_AGENT_HOME: '${PLUGIN_ROOT}',
            FORM_SCHEMA_AGENT_DATA_DIR: '${PLUGIN_DATA}',
            FORM_AGENT_APP_HTML: '${PLUGIN_ROOT}/preview/mcp-app-preview.html',
          },
        },
      },
    }, null, 2) + '\n', 'utf8')
  }
  return { host: 'antigravity', mode: 'plugin', pluginDir, manifestPath, mcpPath: pluginMcpPath, skillPath: path.join(pluginDir, 'skills/form-schema-author'), written: !dryRun }
}

function formatHermesEntry(mcp, pkg, appHtml) {
  const lines = ['  ' + PLUGIN_NAME + ':', '    command: "node"', '    args:', '      - ' + JSON.stringify(mcp), '    env:', '      FORM_AGENT_HOME: ' + JSON.stringify(pkg)]
  if (appHtml && fs.existsSync(appHtml)) lines.push('      FORM_AGENT_APP_HTML: ' + JSON.stringify(appHtml))
  return lines.join('\n')
}

function mergeHermesYaml(configPath, mcp, pkg, appHtml, dryRun) {
  const entry = formatHermesEntry(mcp, pkg, appHtml)
  const block = 'mcp_servers:\n' + entry + '\n'
  let out = block
  if (fs.existsSync(configPath)) {
    const raw = fs.readFileSync(configPath, 'utf8')
    if (!raw.trim()) out = block
    else if (/^mcp_servers:\s*\{\s*\}\s*$/m.test(raw)) out = raw.replace(/^mcp_servers:\s*\{\s*\}\s*$/m, block.trimEnd()) + '\n'
    else if (/^mcp_servers:\s*$/m.test(raw)) {
      const lines = raw.split(/\r?\n/)
      const start = lines.findIndex((l) => /^mcp_servers:\s*$/.test(l))
      let end = lines.length
      for (let i = start + 1; i < lines.length; i += 1) { if (/^\S/.test(lines[i]) && !/^\s*#/.test(lines[i])) { end = i; break } }
      const idx = lines.findIndex((l, i) => i > start && i < end && new RegExp('^  ' + PLUGIN_NAME + ':\\s*$').test(l))
      if (idx !== -1) {
        let eEnd = end
        for (let i = idx + 1; i < end; i += 1) { if (/^  \S/.test(lines[i]) && !/^  #/.test(lines[i])) { eEnd = i; break } }
        lines.splice(idx, eEnd - idx, ...entry.split('\n'))
      } else {
        lines.splice(start + 1, 0, ...entry.split('\n'))
      }
      out = lines.join('\n') + (lines[lines.length - 1] === '' ? '' : '\n')
    } else {
      out = (raw.endsWith('\n') ? raw : raw + '\n') + '\n' + block
    }
  }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(configPath), { recursive: true })
    fs.writeFileSync(configPath, out, 'utf8')
  }
}

function main() {
  const opts = parse(process.argv.slice(2))
  const { pkg, persisted } = resolveInstallRoot(opts)
  const mcp = path.join(pkg, 'bin/form-agent-mcp.cjs')
  const appHtml = path.join(pkg, 'preview/mcp-app-preview.html')
  const env = { FORM_AGENT_HOME: pkg }
  if (fs.existsSync(appHtml)) env.FORM_AGENT_APP_HTML = appHtml
  const entry = { command: 'node', args: [mcp], env }
  const links = []
  const mcpConfigs = []
  const plugins = []
  for (const h of expand(opts.host)) {
    if (h === 'antigravity' && !opts.legacyAntigravity) {
      const pInfo = installAntigravityPlugin(pkg, opts.scope, opts.home, opts.dryRun)
      plugins.push(pInfo)
      links.push({ host: h, mode: 'plugin', link: pInfo.skillPath, pluginDir: pInfo.pluginDir })
      mcpConfigs.push({ host: h, mode: 'plugin', path: pInfo.mcpPath, written: !opts.dryRun })
      continue
    }
    const dest = path.join(skillRoot(h, opts.scope, opts.home), 'form-schema-author')
    if (!opts.dryRun) {
      fs.mkdirSync(path.dirname(dest), { recursive: true })
      try { fs.rmSync(dest, { recursive: true, force: true }) } catch (_) {}
      fs.symlinkSync(path.join(pkg, 'skills/form-schema-author'), dest, 'dir')
    }
    links.push({ host: h, link: dest })
    const mp = mcpPath(h, opts.scope, opts.home)
    if (opts.writeMcp && !opts.dryRun) {
      if (h === 'hermes') {
        mergeHermesYaml(mp, mcp, pkg, appHtml, opts.dryRun)
      } else {
        const prev = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp, 'utf8') || '{}') : {}
        fs.mkdirSync(path.dirname(mp), { recursive: true })
        fs.writeFileSync(mp, JSON.stringify({ ...prev, mcpServers: { ...(prev.mcpServers || {}), 'form-schema-agent': entry } }, null, 2) + '\n')
      }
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
          ...(fs.existsSync(appHtml) ? ['      FORM_AGENT_APP_HTML: ' + JSON.stringify(appHtml)] : []),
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
  process.stdout.write(JSON.stringify({ ok: true, installRoot: pkg, persisted, plugins, links, mcpConfigs, mcpSnippet: { mcpServers: { 'form-schema-agent': entry } }, hermesYamlSnippet: 'mcp_servers:\n' + formatHermesEntry(mcp, pkg, appHtml) + '\n' }, null, 2) + '\n')
}
main()
