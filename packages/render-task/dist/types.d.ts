/**
 * form-render-task 类型定义
 * 对标 docs/form-schema-design.md §3.10-3.12
 */
export type TaskType = 'signature' | 'map' | 'checkCard' | 'wxBill' | 'signDoc' | 'auth_contract' | 'xinge_authorize' | 'contact_info' | 'business_info' | 'card_info_auth' | 'outside_authorize' | 'subForm' | 'taxLink' | 'standard_tianxun_paas_auth' | 'tianxun_paas_auth' | 'h5_jump' | 'business_agency' | 'inqure_tax_administartion' | 're_credit_living' | 'face_verify_sign' | 'navigate_h5_tax_copy' | 'bank_bill_files' | 'company_seal';
export type TaskJumpMode = 'navigate' | 'subForm' | 'webview' | 'inline' | 'actionSheet';
export interface TaskHandlerMeta {
    /** 行为模式 */
    jumpMode: TaskJumpMode;
    /** [navigate/subForm/webview] 跳转目标页面路径 */
    page?: string;
    /** [所有模式] 回来后的回调全局 key */
    callbackKey?: string;
    /** actionSheet 的选项列表 */
    actions?: ActionSheetItem[];
    /** 分类标注（Schema 可读性，端侧不依赖） */
    category?: 'TASKS' | 'CUSTOMER_TASK' | 'inline';
    /** UI 展示分类（驱动 TaskControl 选择渲染哪个子组件） */
    uiCategory: TaskUICategory;
}
export interface ActionSheetItem {
    label: string;
    type: 'navigate' | 'chooseImage';
    page?: string;
}
export interface TaskContext {
    /** 控件 key */
    key: string;
    /** 控件配置（含 props 中所有字段） */
    controlConfig: Record<string, any>;
    /** 控件当前值 */
    value: any;
    /** 收集表单数据（跳过校验） */
    getFormData: () => Record<string, any>;
    /** 写入控件值 */
    setControlData: (key: string, value: any, opts?: {
        skipVerify?: boolean;
    }) => void;
    /** 注册待完成任务 */
    saveTask: (opts: {
        type: string;
        resolveFn: (v: any) => void;
        rejectFn: () => void;
    }) => void;
}
export interface TaskHandler {
    /** 跳转前守卫：返回 false 阻止跳转 */
    guard?: (ctx: TaskContext) => Promise<boolean>;
    /** 跳转前钩子：准备参数/构建 URL，返回 string 作为最终跳转 URL */
    beforeJump?: (ctx: TaskContext) => Promise<string | void>;
    /** 回调用转换函数：rawData → 表单值 */
    callback?: (rawData: any, ctx: TaskContext) => any;
    /** [inline] 内联执行函数 */
    action?: (ctx: TaskContext) => Promise<any>;
}
export declare const TASK_CATEGORIES: {
    TASKS: "TASKS";
    CUSTOMER_TASK: "CUSTOMER_TASK";
    INLINE: "inline";
};
export type TaskUICategory = 'subForm' | 'h5' | 'native' | 'api' | 'customer' | 'inline';
