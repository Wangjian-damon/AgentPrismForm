import type { FormSchema, FormItem, FormApi, FormControlType, FieldRelation } from './types';
import type { EvaluateExpressionOptions } from './expression';
export interface StorageAdapter {
    get(key: string): any;
    set(key: string, value: any): void;
    remove(key: string): void;
}
export type FormCoreEvent = 'afterInit' | 'beforeSubmit' | 'afterSubmit' | 'beforeChange' | 'afterChange' | 'checkFail' | 'relationTrace' | 'controlJump' | 'controlAction' | 'fetchAPI' | 'addApiParam' | 'fetchFormFields';
type EventHandler = (...args: any[]) => any;
/** RelationTraceEffect（联动轨迹单条效果）：source 变更后某个 target 的 old→new */
export interface RelationTraceEffect {
    target: string;
    effect: 'value' | 'visible' | 'disabled';
    type: 'local' | 'remote';
    oldValue: any;
    newValue: any;
    logic?: string;
}
/** RelationTrace（最近一次联动轨迹） */
export interface RelationTrace {
    sourceKey: string;
    sourceValue: any;
    at: number;
    evaluated: Array<{
        target: string;
        effect: string;
        type: string;
        whenActive: boolean;
        logic?: string;
    }>;
    applied: RelationTraceEffect[];
}
/** ValidateFailDetail（最近一次校验失败明细） */
export interface ValidateFailDetail {
    key: string;
    errMsg: string;
    popMsg: string;
    value: any;
    at: number;
    rules: Array<{
        type: string;
        message?: string;
        trigger?: string;
    }>;
}
/** FieldExplanation（字段可调试快照） */
export interface FieldExplanation {
    key: string;
    exists: boolean;
    type?: FormControlType;
    label?: string;
    value?: any;
    visible?: boolean;
    disabled?: boolean;
    errMsg?: string;
    warningMsg?: string;
    required?: boolean;
    dataKey?: string;
    rules?: Array<{
        type: string;
        message?: string;
        trigger?: string;
    }>;
    asSource: FieldRelation[];
    asTarget: Array<{
        sourceKey: string;
        relation: FieldRelation;
    }>;
}
export declare class FormCore {
    schema: FormSchema;
    private _fields;
    private _itemMap;
    private _relationsMap;
    private _listeners;
    private _storage;
    private _isInit;
    private _dirtyTracking;
    private _expressionOptions;
    private _queue;
    private _pendingAsyncTasks;
    private _isProcessing;
    private _lastRelationTrace;
    private _lastValidateFails;
    constructor(schema: FormSchema, storage?: StorageAdapter, expressionOptions?: EvaluateExpressionOptions);
    get fields(): Record<string, any>;
    get isInit(): boolean;
    getItem(key: string): FormItem;
    /** 最近一次联动轨迹（无则 null） */
    getLastRelationTrace(): RelationTrace | null;
    /** 最近一批校验失败明细（按发生顺序；新的 setControlData 校验会追加/覆盖同 key） */
    getLastValidateFails(): ValidateFailDetail[];
    clearDebugTraces(): void;
    /**
     * explainField（字段可调试快照）：当前态 + 规则摘要 + 作为 source/target 的 relations
     */
    explainField(key: string): FieldExplanation;
    /**
     * 统一表达式 seam；AI/不可信预览传入 untrusted + safe-v1
     */
    private _evalLogic;
    private _recordValidateFail;
    /**
     * 初始化表单
     * 数据源优先级：initData > storedData > paybackData > defaultValue > defaultSelectCode
     */
    init(initData?: Record<string, any>): Promise<void>;
    /**
     * 设置控件数据 — 完整中间件管道
     * eventType 控制校验/存储时机（对标 parser IGNORE_FORMEVENTTYPES）
     */
    setControlData(key: string, value: any, opts?: {
        skipVerify?: boolean;
        skipRelation?: boolean;
        extraFields?: Record<string, any>;
        changeType?: string;
        eventType?: string;
        /** task 控件回写时设为 true，阻止再次发射 controlJump */
        skipJump?: boolean;
    }): void;
    /**
     * 校验所有可见字段，设置 errMsg 并触发 afterChange
     * 用于提交前展示所有错误
     */
    validateAll(): boolean;
    getControlData(key: string): any;
    /**
     * 【差异1+差异2 修复】收集表单数据 — 对标原 collectFormData
     */
    collectFormData(opts?: {
        skipVerify?: boolean;
    }): Record<string, any>;
    /**
     * 【缺口 9】异步收集（含 serverValidate）
     */
    collectFormDataAsync(opts?: {
        skipVerify?: boolean;
    }): Promise<Record<string, any>>;
    /**
     * 【缺口 10】提交表单 — isClearStore
     */
    submitForm(opts?: {
        skipVerify?: boolean;
        isClearStore?: boolean;
    }): Promise<any>;
    clearStore(): void;
    on(event: FormCoreEvent, handler: EventHandler): void;
    off(event: FormCoreEvent, handler: EventHandler): void;
    destroy(): void;
    /**
     * 公开的 API 调用方法（供控件层主动发起请求：搜索、验证码等）
     * @param apiIdOrApi - API ID 字符串或 FormApi 对象
     * @param injects - 额外注入的上下文参数
     * @returns 经过 interptor 转换后的响应数据
     */
    fetchApi(apiIdOrApi: string | FormApi, injects?: Record<string, any>): Promise<any>;
    flush(): void;
    flushAsync(): Promise<void>;
    /**
     * 搜集增量字段数据，转换为 interrupt item 格式。
     * 仅返回 _dirty=true 且值与原始 answer 不同的字段。
     *
     * @param interruptItems - AI 对话返回的原始 interrupt.data.items（作为模板和基线）
     * @returns 仅包含被修改字段的 InterruptItem[]（与入参格式一致）
     */
    collectDirtyData(interruptItems: any[]): any[];
    /**
     * 重置 dirty 标记。
     * 不带参数：重置所有字段
     * 带参数：重置指定字段
     */
    resetDirty(key?: string): void;
    private _trackAsync;
    private _drainQueue;
    private _computeShowValue;
    private _computeExtraJson;
    private _applyRelations;
    private _persistField;
    private _buildSnapshot;
    private _buildFormValues;
    private _buildFormValuesWithBusinessFields;
    private _validateListCollections;
    /**
     * 将当前字段值转换为 interrupt item 格式
     * select → "code: name" + answer_items
     * address → 拼接名 + answer_extra_json
     * input/text → String(value)
     */
    private _formatInterruptAnswer;
    /**
     * 【差异7】选择器默认值解析 — 对标 getDefaultValue
     */
    private _resolveSelectDefault;
    private _normalSelectDefault;
    private _multiStepSelectDefault;
    /**
     * 对标原 legacy-form-core processRequest + parser-mixin doSpecificFetch：
     * 0. accessMode 校验（非前端直调 → 跳过）
     * 1. additionParams → 从 injects 计算额外请求参数
     * 2. api.params → 逐参数注入，emit addApiParam 让消费者处理，回退到 default
     * 3. 发射 fetchAPI 事件 → 消费者执行 HTTP 调用
     * 4. interptor → 转换响应数据
     * 5. extraLogic → 副作用（如弹窗提示）
     * 6. failback → 错误时兜底返回
     */
    private _fetchAPI;
    private _emit;
    private _emitAsync;
}
export {};
