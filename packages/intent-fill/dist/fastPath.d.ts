import type { ActiveContextSlice, FillBeat } from './types';
export interface FastPathResult {
    matched: boolean;
    patch: Record<string, unknown>;
    mentions: Record<string, string>;
    matchedRule?: string;
}
export declare function parseSimpleNumber(raw: string): number | null;
/**
 * 1ms 确定性快通道：
 * 仅处理高度明确、无歧义的短答（单手机号 / 单邮箱 / 唯一命中选项 / 明确开关是与否 / 单缺口数字），
 * 遇到长句、多字段组合或纠错语境一律交还本地 SLM，绝不抢答漏提。
 */
export declare function tryFastPathExtract(text: string, activeBeat: FillBeat | null, slice: ActiveContextSlice): FastPathResult;
