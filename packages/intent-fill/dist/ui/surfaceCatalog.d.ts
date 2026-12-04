import type { UiIconName } from './icons';
/**
 * 收敛后的极简交付视图目录（彻底砍掉 C 端 5 选 1 范式迷宫）：
 * - flow（主力默认）：零断点聚焦填表 + 底栏随时触发拍图/贴字/按住说话（100% 通用任意 Schema）
 * - prose（言笺终审/微调）：暖纸自然语言核对陈述 + 单空连续自动连跳（全部填齐自动进入终审落款）
 * - classic（极简清单）：1~4 项微表自动直出 & ?ui=classic 向下兼容
 */
export type IntakeViewId = 'flow' | 'prose' | 'classic';
/** 向下兼容类型别名（旧参数 vnext/voice/snap 自动映射至统一体验） */
export type IntakeSurfaceId = IntakeViewId | 'vnext' | 'voice' | 'snap';
export interface IntakeViewMeta {
    id: IntakeViewId;
    shortName: string;
    name: string;
    iconName: UiIconName;
    tagline: string;
}
export declare const INTAKE_VIEWS: IntakeViewMeta[];
export declare function normalizeIntakeView(raw?: string | null): IntakeViewId;
export declare function getViewMeta(id: IntakeViewId): IntakeViewMeta;
