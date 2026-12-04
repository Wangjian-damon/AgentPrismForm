import type { UiIconName } from './icons'

/**
 * 收敛后的极简交付视图目录（彻底砍掉 C 端 5 选 1 范式迷宫）：
 * - flow（主力默认）：零断点聚焦填表 + 底栏随时触发拍图/贴字/按住说话（100% 通用任意 Schema）
 * - prose（言笺终审/微调）：暖纸自然语言核对陈述 + 单空连续自动连跳（全部填齐自动进入终审落款）
 * - classic（极简清单）：1~4 项微表自动直出 & ?ui=classic 向下兼容
 */

export type IntakeViewId = 'flow' | 'prose' | 'classic'
/** 向下兼容类型别名（旧参数 vnext/voice/snap 自动映射至统一体验） */
export type IntakeSurfaceId = IntakeViewId | 'vnext' | 'voice' | 'snap'

export interface IntakeViewMeta {
  id: IntakeViewId
  shortName: string
  name: string
  iconName: UiIconName
  tagline: string
}

export const INTAKE_VIEWS: IntakeViewMeta[] = [
  {
    id: 'flow',
    shortName: '填写',
    name: '聚焦填写',
    iconName: 'layers',
    tagline: '单焦点卡片零断点推进，拍图/说话/手填全顺手',
  },
  {
    id: 'prose',
    shortName: '言笺',
    name: '言笺核对',
    iconName: 'doc',
    tagline: '自然语言陈述总览，一眼查错、连跳微调与落款签发',
  },
  {
    id: 'classic',
    shortName: '清单',
    name: '极简清单',
    iconName: 'list',
    tagline: '适合 1～4 项微表与完整字段对照',
  },
]

export function normalizeIntakeView(raw?: string | null): IntakeViewId {
  if (raw === 'prose') return 'prose'
  if (raw === 'classic') return 'classic'
  return 'flow'
}

export function getViewMeta(id: IntakeViewId): IntakeViewMeta {
  return INTAKE_VIEWS.find((v) => v.id === id) || INTAKE_VIEWS[0]
}
