import type { FormSchema } from '@agentprismform/core';
/** API 返回的单条问答记录 */
interface QuestionItem {
    item_key: string;
    item_name: string;
    answer?: any;
    answered: boolean;
    options?: string;
    answer_extra_json?: string;
}
/**
 * 将外部问答接口返回的数据转换为 FormCore.init() 所需的 initData。
 *
 * 处理逻辑：
 * - 跳过未回答的项
 * - select/cascader：尝试从 options 中将 answer(code) 解析为 {code, name} 对象
 * - 其他类型：直接使用 answer 原值
 *
 * @param items - API 返回的 items 数组
 * @param schema - 表单 Schema（用于查找 initOptions 做 code→name 映射）
 * @returns initData 对象 { [key]: value }
 */
export declare function questionsToInitData(items: QuestionItem[], schema: FormSchema): {
    initData: Record<string, any>;
    extraJsonMap: Record<string, any>;
};
export {};
