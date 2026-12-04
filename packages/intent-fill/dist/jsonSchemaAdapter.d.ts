import type { FormControlType, FormSchema } from '@agentprismform/core';
export interface StandardJsonSchema {
    $schema?: string;
    $id?: string;
    $ref?: string;
    $defs?: Record<string, StandardJsonSchema>;
    definitions?: Record<string, StandardJsonSchema>;
    title?: string;
    description?: string;
    type?: string | string[];
    format?: string;
    properties?: Record<string, StandardJsonSchema>;
    required?: string[];
    enum?: unknown[];
    const?: unknown;
    oneOf?: StandardJsonSchema[];
    anyOf?: StandardJsonSchema[];
    allOf?: StandardJsonSchema[];
    items?: StandardJsonSchema;
    default?: unknown;
    examples?: unknown[];
    minLength?: number;
    maxLength?: number;
    pattern?: string;
    minimum?: number;
    maximum?: number;
    exclusiveMinimum?: number;
    exclusiveMaximum?: number;
    multipleOf?: number;
    minItems?: number;
    maxItems?: number;
    readOnly?: boolean;
    if?: StandardJsonSchema;
    then?: StandardJsonSchema;
    else?: StandardJsonSchema;
    /** 可选 AgentPrismForm 扩展提示（标准 JSON Schema 允许任意 x-* 关键字） */
    'x-prism-type'?: FormControlType;
    'x-control'?: FormControlType;
    'x-prism-placeholder'?: string;
    'x-prism-help'?: string;
    'x-prism-multiline'?: boolean;
    'x-prism-group'?: string;
    [key: string]: unknown;
}
export interface FromJsonSchemaOptions {
    /** 验证提示与占位文案语言；缺省时根据 Schema 文本自动识别 zh-CN / en-US */
    locale?: 'en-US' | 'zh-CN';
    /** 指定生成的 storageKey（默认由 $id 或 title 派生） */
    storageKey?: string;
    /** 默认分组标题（仅当根节点存在直接标量字段时使用） */
    defaultGroupTitle?: string;
    /** 单选选项超过该阈值时自动切换为下拉 select（默认 5） */
    radioMaxOptions?: number;
    /** 显式版本号（默认 '1.0.0'） */
    version?: string;
}
/** 判断输入对象是否为标准 JSON Schema（而非原生 FormSchema） */
export declare function isJsonSchema(input: unknown): input is StandardJsonSchema;
/**
 * 将任意标准 JSON Schema (Draft-07 / 2019-09 / 2020-12 / Zod v4 `z.toJSONSchema()`)
 * 确定性转换为 AgentPrismForm 原生 `FormSchema`，直接驱动 FormCore、三端渲染与 Cognitive Intake。
 */
export declare function fromJsonSchema(input: StandardJsonSchema, options?: FromJsonSchemaOptions): FormSchema;
/** 通用入口：同时接受原生 FormSchema 或标准 JSON Schema（无缝双模兼容） */
export declare function ensureFormSchema(input: FormSchema | StandardJsonSchema, options?: FromJsonSchemaOptions): FormSchema;
