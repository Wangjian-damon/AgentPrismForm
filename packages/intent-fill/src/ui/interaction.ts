import type { VaultMatchPlan } from './localVault'
import type { ProseParagraphTemplate } from './proseComposer'
import type { IntakeViewId } from './surfaceCatalog'
import type { CognitiveWorkbenchState, UiFieldView } from './transport'

/**
 * 声明式交互策略与插槽覆写契约（零 DOM / 零 node:* 依赖）：
 * 允许宿主按业务诉求自由组合交互视图、开关任意多模态能力、替换文案或接管局部控件渲染，
 * 而底层认知状态机、防幻觉护栏与 5 大 SPI 保持 100% 通用一致。
 */

export interface IntakeCapabilitiesConfig {
  /** 是否显示语音输入按钮（默认 true） */
  voice?: boolean
  /** 是否显示拍图/证件识别抽屉入口（默认 true） */
  scan?: boolean
  /** 是否显示底部自然语言粘贴/补充输入栏（默认 true） */
  textAssist?: boolean
  /** 是否启用个人资料袋 / 宿主账号授权预填卡（默认 true） */
  vault?: boolean
  /** 是否启用 5 秒分片协作接力（「甩给 TA」）（默认 true） */
  relay?: boolean
  /** 是否显示明文/脱敏切换按钮（默认 true） */
  piiToggle?: boolean
}

export interface IntakeCopyConfig {
  /** 覆盖最终提交按钮文案 */
  submitCta?: string
  /** 覆盖切入「言笺核对」按钮文案 */
  proseToggleLabel?: string
  /** 覆盖返回「聚焦填写」按钮文案 */
  flowToggleLabel?: string
  /** 覆盖底栏自然语言辅助输入提示词 */
  assistPlaceholder?: string
}

export interface IntakeInteractionConfig {
  /** 默认进入视图（默认 'flow'：聚焦填写） */
  defaultView?: IntakeViewId
  /** 允许用户切换的视图列表（默认 ['flow', 'prose']；仅传一项即锁定单一交互形态） */
  allowedViews?: IntakeViewId[]
  /** 全部基础项填齐后是否自动切入暖纸「言笺」终审落款（默认 true；若 allowedViews 不含 'prose' 则自动关闭） */
  autoProseOnReady?: boolean
  /** 言笺单空托盘确认后是否自动丝滑连跳下一空位（默认 true） */
  continuousTrayAdvance?: boolean
  /** 多模态与辅助能力开关 */
  capabilities?: IntakeCapabilitiesConfig
  /** 可选：为任意 FormSchema 注入定制自然语言段落模板 */
  proseTemplates?: ProseParagraphTemplate[]
  /** 可选：文案定制 */
  copy?: IntakeCopyConfig
}

export interface ResolvedInteractionConfig {
  defaultView: IntakeViewId
  allowedViews: IntakeViewId[]
  autoProseOnReady: boolean
  continuousTrayAdvance: boolean
  capabilities: Required<IntakeCapabilitiesConfig>
  proseTemplates?: ProseParagraphTemplate[]
  copy: IntakeCopyConfig
}

export interface IntakeSlotContext {
  state: CognitiveWorkbenchState
  /** 在自定义控件内部直接提交字段值（也可返回含 data-action/data-role 的标准 HTML 复用委托事件） */
  editField: (key: string, value: unknown) => Promise<void>
  /** 刷新当前渲染 */
  requestRender: () => void
  /** 默认渲染回退（方便只针对特定字段类型覆写，其余字段走默认） */
  renderDefault: () => string
}

export interface IntakeSlotRenderers {
  /**
   * 覆写单个字段的输入控件渲染：返回非空字符串即替换默认控件，返回 null/undefined 自动回退默认控件。
   * 适合接入自定义银行卡选择器、地图选点器、品牌自定义单选器等。
   */
  renderFieldControl?: (field: UiFieldView, ctx: IntakeSlotContext) => string | null | undefined
  /** 覆写顶部资料授权卡（返回 null/undefined 回退默认） */
  renderVaultBanner?: (plan: VaultMatchPlan, ctx: Omit<IntakeSlotContext, 'editField'>) => string | null | undefined
  /** 覆写最终提交回执页（返回 null/undefined 回退默认） */
  renderFinalized?: (state: CognitiveWorkbenchState, ctx: Omit<IntakeSlotContext, 'editField'>) => string | null | undefined
}

export function resolveInteractionConfig(
  input?: IntakeInteractionConfig | null,
  fallbackSubmitCta?: string,
): ResolvedInteractionConfig {
  const cfg = input || {}
  const rawAllowed = Array.isArray(cfg.allowedViews) && cfg.allowedViews.length > 0 ? cfg.allowedViews : ['flow', 'prose']
  const allowedViews = [...new Set(rawAllowed)] as IntakeViewId[]
  const requestedDefault = cfg.defaultView || allowedViews[0] || 'flow'
  const defaultView: IntakeViewId = allowedViews.includes(requestedDefault) ? requestedDefault : allowedViews[0]
  const canAutoProse = allowedViews.includes('prose')
  const autoProseOnReady = cfg.autoProseOnReady !== undefined ? Boolean(cfg.autoProseOnReady) && canAutoProse : canAutoProse
  const continuousTrayAdvance = cfg.continuousTrayAdvance !== false

  const caps = cfg.capabilities || {}
  return {
    defaultView,
    allowedViews,
    autoProseOnReady,
    continuousTrayAdvance,
    capabilities: {
      voice: caps.voice !== false,
      scan: caps.scan !== false,
      textAssist: caps.textAssist !== false,
      vault: caps.vault !== false,
      relay: caps.relay !== false,
      piiToggle: caps.piiToggle !== false,
    },
    proseTemplates: cfg.proseTemplates,
    copy: {
      ...(fallbackSubmitCta ? { submitCta: fallbackSubmitCta } : {}),
      ...(cfg.copy || {}),
    },
  }
}
