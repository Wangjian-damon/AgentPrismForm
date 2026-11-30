import type { FormSchema, OptionItem } from './types';
export interface QuestionnaireField {
    /** 对应 FormItem.key，AI 引擎回传答案时使用 */
    key: string;
    /** 问题文案，对应 FormItem.label，为空时回退到 key */
    question: string;
    /** 跨 group 自增序号，从 1 开始 */
    question_seq: number;
    /** 控件类型：input / select / search / address / task 等 */
    type: string;
    /** 字段详细描述，对应 FormItem.description */
    description?: string;
    /** 是否必填 */
    required?: boolean;
    /** 可选答案列表，仅当 FormItem.initOptions 非空时输出 */
    options?: OptionItem[];
    /** 校验提示（非 required 规则的 message 用 "; " 拼接），仅当过滤后非空时输出 */
    validation?: string;
}
export interface QuestionnaireGroup {
    /** 对应 FormGroup.key */
    key: string;
    /** 分组标题，对应 FormGroup.title */
    title?: string;
    /** 分组描述，对应 FormGroup.description */
    description?: string;
    /** 该组内的字段列表 */
    fields: QuestionnaireField[];
}
/**
 * 将 FormSchema 转换为 AI 对话引擎所需的问卷结构。
 *
 * @param schema - 已解析的表单 schema
 * @returns 按 group 组织的问卷列表，每个 group 内包含其字段数组
 *
 * 使用示例:
 * ```ts
 * import schema from './schema.json'
 * const questionnaire = schemaToQuestionnaire(schema)
 * ```
 */
export declare function schemaToQuestionnaire(schema: FormSchema): QuestionnaireGroup[];
