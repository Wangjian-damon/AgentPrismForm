import type { FormItem, FormSchema } from '@agentprismform/core';
import type { FieldProposalItem, FillLocale, FillPlan } from './types';
export declare function maskSensitiveValue(item: FormItem, display: string): {
    isPii: boolean;
    masked: string;
};
/**
 * 确定性表单采集规划器（0ms，零大模型调用）：
 * 自动分析任意 FormSchema 的拓扑结构（分组、relations 显隐分岔、必填项、本人禁填项），
 * 生成最优节拍（Beats）、分岔剪枝计数、自动口语引导、1ms 快捷芯片与已显影档案胶囊。
 */
export declare function buildFillPlan(schema: FormSchema, runtimeFields: Record<string, any>, options?: {
    locale?: FillLocale;
    dictionaryFields?: string[];
    criticalFields?: string[];
    pendingProposals?: FieldProposalItem[];
    touchedKeys?: ReadonlySet<string>;
    recentlyUpdatedKeys?: ReadonlySet<string>;
    dictionaryLabelMap?: ReadonlyMap<string, string>;
}): FillPlan;
