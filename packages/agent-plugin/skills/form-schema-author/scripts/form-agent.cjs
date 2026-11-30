#!/usr/bin/env node
/**
 * 宿主无关技能入口：解析可迁移包内 bin/form-agent.cjs。
 * 优先 FORM_AGENT_HOME；否则从本文件向上查找含 bin/form-agent.cjs 的包根。
 */
const fs = require('node:fs')
const path = require('node:path')

function resolveCli() {
  const fromEnv = process.env.FORM_AGENT_HOME
  if (fromEnv) {
    const candidate = path.resolve(fromEnv, 'bin/form-agent.cjs')
    if (fs.existsSync(candidate)) return candidate
    throw new Error(`FORM_AGENT_HOME 无效：未找到 ${candidate}`)
  }
  let dir = __dirname
  for (let i = 0; i < 8; i++) {
    const candidate = path.join(dir, 'bin/form-agent.cjs')
    if (fs.existsSync(candidate)) return candidate
    const parent = path.dirname(dir)
    if (parent === dir) break
    dir = parent
  }
  throw new Error(
    '未找到 form-agent CLI。请将 FORM_AGENT_HOME 设为能力包根目录（含 bin/form-agent.cjs），或从完整可迁移包内的 skills/.../scripts 调用。',
  )
}

void require(resolveCli()).run(process.argv.slice(2))
