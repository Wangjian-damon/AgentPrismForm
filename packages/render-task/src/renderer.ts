/**
 * TaskRenderer — 平台无关的任务执行引擎
 * 对标 docs/form-schema-design.md §3.11
 */
import type { TaskContext, TaskHandler, TaskHandlerMeta } from './types'
import type { TaskJumpMode } from './types'
import { getTaskMeta } from './registry'

// ═══════════════════════════════════════════════════════════════
// 消费者注入的 handler（由 setTaskHandlers 设置）
// ═══════════════════════════════════════════════════════════════

let _handlers: Record<string, TaskHandler> = {}

/** 注入 task 处理函数 */
export function setTaskHandlers(handlers: Record<string, TaskHandler>) {
  _handlers = { ...handlers }
}

/** 获取已注册的 task 处理函数 */
export function getTaskHandlers(): Record<string, TaskHandler> {
  return { ..._handlers }
}

/** 获取某个 taskType 的 handler（合并 registry 元数据 + 消费方业务逻辑） */
function getHandler(taskType: string): { meta: TaskHandlerMeta; handler: TaskHandler } | null {
  const meta = getTaskMeta(taskType)
  if (!meta) return null
  const handler = _handlers[taskType] || {}
  return { meta, handler }
}

// ═══════════════════════════════════════════════════════════════
// TaskRenderer
// ═══════════════════════════════════════════════════════════════

export const TaskRenderer = {
  /**
   * 执行一个任务。
   * @param taskType - 任务类型
   * @param ctx - 任务上下文
   * @param resolveFn - 成功回调（写入表单值）
   * @param rejectFn - 失败回调
   * @param navigateFn - 页面跳转函数（平台注入：wx.navigateTo / Taro.navigateTo / router.push）
   * @param showActionSheetFn - ActionSheet 函数（平台注入）
   */
  async execute(
    taskType: string,
    ctx: TaskContext,
    resolveFn: (value: any) => void,
    rejectFn: () => void,
    navigateFn: (url: string) => void,
    showActionSheetFn?: (items: Array<{ label: string }>) => Promise<number>,
  ) {
    const entry = getHandler(taskType)
    if (!entry) {
      console.error(`[TaskRenderer] Unknown taskType: ${taskType}`)
      rejectFn()
      return
    }
    const { meta, handler } = entry

    // 1. guard check
    if (handler.guard) {
      const ok = await handler.guard(ctx)
      if (!ok) return
    }

    // 2. beforeJump → 构建 URL
    let url: string | void = meta.page
    if (handler.beforeJump) {
      try {
        url = (await handler.beforeJump(ctx)) || url
      } catch (e) {
        console.error(`[TaskRenderer] beforeJump error:`, e)
        return
      }
    }

    // 3. save task
    ctx.saveTask({ type: taskType, resolveFn, rejectFn })

    // 4. execute jump
    await executeJump(meta.jumpMode, url, ctx, handler, navigateFn, showActionSheetFn)
  },

  /**
   * onShow 回调：处理任务返回结果
   * 消费方在页面 onShow 中调用此方法。
   */
  handleCallback(
    taskType: string,
    rawData: any,
    ctx: TaskContext,
  ): any {
    const entry = getHandler(taskType)
    if (!entry) return rawData
    const { handler } = entry

    if (handler.callback) {
      return handler.callback(rawData, ctx)
    }
    return rawData
  },

  /** 获取 registry 元数据 */
  getMeta: getTaskMeta,
}

// ═══════════════════════════════════════════════════════════════
// executeJump — 根据 jumpMode 执行不同行为
// ═══════════════════════════════════════════════════════════════

async function executeJump(
  jumpMode: TaskJumpMode,
  url: string | void,
  ctx: TaskContext,
  handler: TaskHandler,
  navigateFn: (url: string) => void,
  showActionSheetFn?: (items: Array<{ label: string }>) => Promise<number>,
) {
  switch (jumpMode) {
    case 'navigate':
    case 'subForm':
    case 'webview':
      if (url) navigateFn(url)
      break

    case 'inline': {
      if (!handler.action) {
        console.warn('[TaskRenderer] inline task missing action handler')
        return
      }
      const result = await handler.action(ctx)
      ctx.saveTask({ type: 'inline_done', resolveFn: () => {}, rejectFn: () => {} })
      break
    }

    case 'actionSheet': {
      if (!showActionSheetFn) {
        console.warn('[TaskRenderer] actionSheet not supported on this platform')
        return
      }
      const meta = getTaskMeta(ctx.key)
      const actions = meta?.actions || []
      const idx = await showActionSheetFn(actions.map(a => ({ label: a.label })))
      if (idx < 0) return
      const item = actions[idx]
      if (item.type === 'navigate' && item.page) {
        navigateFn(item.page)
      }
      break
    }
  }
}
