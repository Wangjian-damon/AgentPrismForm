export interface FormSchema {
    version: string;
    /** 表单标题（可选，用于渲染表单顶层标题区） */
    title?: string;
    /** 表单说明（可选，用于渲染表单顶层副标题/描述） */
    description?: string;
    groups: FormGroup[];
    apis: FormApi[];
    submitApi?: string;
    storageKey?: string;
}
export interface FormGroup {
    key: string;
    title?: string;
    description?: string;
    items: FormItem[];
    visible?: VisibilityLogic;
}
export interface FormItem {
    /** 字段名，对应 formData[key] */
    key: string;
    /** 控件类型 */
    type: FormControlType;
    /** 子表单模板（仅 type='list' 时有意义）：每一项的字段定义 */
    subItems?: FormItem[];
    /** 可重复子表单配置（仅 type='list'） */
    listMeta?: {
        /** 最少条数，默认 1 */
        minItems?: number;
        /** 最多条数，默认无上限 */
        maxItems?: number;
        /** 添加按钮文案，默认"+添加" */
        addButtonText?: string;
        /** 是否允许删除，默认 true */
        removable?: boolean;
    };
    /** 标签文字 */
    label?: string;
    /**
     * 标签位置: top=竖直(上下), left=水平(左右)。
     * 渲染层对齐 TDesign Form `labelAlign`（top / left；表单级还可 right），见 form-render-ui form-layout。
     */
    labelPosition?: 'top' | 'left';
    /** 水平模式下的标签宽度，如 120 或 '6em'；对齐 TD Form labelWidth（默认 81px） */
    labelWidth?: number | string;
    /** 是否显示必填星号 */
    required?: boolean;
    /** 占位文字 */
    placeholder?: string;
    /** 帮助/说明文字 */
    help?: string;
    /** 点击问号弹出的提示 */
    tooltip?: string;
    /** 字段详细描述（支持富文本/Markdown，供 AI 引擎和 UI 渲染使用） */
    description?: string;
    /** 默认是否可见，默认 true */
    visible?: boolean;
    /** 默认是否禁用，默认 false */
    disabled?: boolean;
    /** 是否只读 */
    readonly?: boolean;
    /** 默认值 */
    defaultValue?: any;
    /** 默认值模式：literal（字面量）不求值；省略时保留历史表达式兼容。 */
    defaultValueMode?: 'literal';
    /** collectFormData 时的类型转换 */
    valueType?: ValueType;
    /** 空值策略：preserve（保留空值）防止可选数字空值转换为0。 */
    emptyValuePolicy?: 'preserve';
    /** 展示值计算模板 (原 showValueLogic) */
    showValueTemplate?: string;
    /** 校验规则列表 (原 frontValidate + required + byteLenth) */
    rules?: FormRule[];
    /** 警告型校验，不阻止提交只弹窗提示 (原 warningValidate) */
    warningRules?: FormRule[];
    /** 服务端校验 API ID (原 serverValidate) */
    serverValidate?: string;
    /** 是否本地存储，默认 true (原 isStore) */
    persistable?: boolean;
    /** 是否需要反显历史数据，默认 true (原 extra.needless 取反) */
    backfillable?: boolean;
    /** 是否需要提交，默认 true (原 extra.submitless 取反) */
    submittable?: boolean;
    /** 隐藏时也收集数据 (原 needDataWhenNotShow) */
    collectWhenHidden?: boolean;
    /** 自动填充类型 (原 extra.need_auto_fill) */
    autoFill?: 'address' | 'gps' | string;
    /** 字段联动 (原 relations) */
    relations?: FieldRelation[];
    /** 可见性逻辑 */
    visibilityLogic?: VisibilityLogic;
    /** 初始化时触发联动 (原 needInitRelations) */
    initRelationsAtStart?: boolean;
    /** 隐藏时是否也执行联动 (原 needRelationsWhenNotShow) */
    relationsWhenHidden?: boolean;
    /** 初始选项列表 (原 initOptions) */
    initOptions?: OptionItem[];
    /** 各控件类型的专属属性 (原 config 上平铺的控件专属字段) */
    props?: ControlProps;
    /** 扩展配置 (原 extra，保留兼容) */
    extra?: Record<string, any>;
}
export type FormControlType = 'input' | 'textarea' | 'number' | 'idcard' | 'phone' | 'bankCard' | 'search' | 'select' | 'cascader' | 'address' | 'address5' | 'addressPinyin' | 'date' | 'dateRange' | 'verifyCode' | 'imageUpload' | 'fileUpload' | 'slider' | 'switch' | 'radioGroup' | 'checkboxGroup' | 'stepper' | 'rate' | 'agreement' | 'signature' | 'task' | 'custom' | 'list';
export type ValueType = 'string' | 'number' | 'boolean' | 'array' | 'object' | 'no';
/**
 * 外跳任务类型枚举（文档索引，FormCore 不感知具体类型）。
 * 消费者通过 controlJump 事件的 taskType 自行路由。
 *
 * 分类：
 *   TASKS（子表单）: card_info_auth | outside_authorize | contact_info | business_info | subForm
 *   TASKS（H5/WebView）: taxLink | standard_tianxun_paas_auth | tianxun_paas_auth | h5_jump
 *   TASKS（原生页面）: xinge_authorize | bank_bill_files | map | signature | checkCard | wxBill | signDoc | auth_contract
 *   TASKS（内联/API）: business_agency | company_seal | inqure_tax_administartion
 *   CUSTOMER_TASK（SDK）: re_credit_living | face_verify_sign
 *   inline: navigate_h5_tax_copy
 */
export type TaskType = 'card_info_auth' | 'outside_authorize' | 'contact_info' | 'business_info' | 'subForm' | 'taxLink' | 'standard_tianxun_paas_auth' | 'tianxun_paas_auth' | 'h5_jump' | 'xinge_authorize' | 'bank_bill_files' | 'map' | 'signature' | 'checkCard' | 'wxBill' | 'signDoc' | 'auth_contract' | 'business_agency' | 'company_seal' | 'inqure_tax_administartion' | 're_credit_living' | 'face_verify_sign' | 'navigate_h5_tax_copy';
export interface ControlProps {
    maxlength?: number;
    minlength?: number;
    /**
     * 按「字符可视宽度/grapheme」限制（对齐 TDesign maxcharacter）。
     * 与 maxlength 二选一语义：同时存在时渲染层优先 maxcharacter。
     */
    maxcharacter?: number;
    /** 是否显示清除按钮（对齐 TDesign Input.clearable） */
    clearable?: boolean;
    /** 清除按钮触发时机（对齐 TDesign clearTrigger） */
    clearTrigger?: 'always' | 'focus';
    /** 是否显示字数统计（对齐 TDesign Textarea.indicator / Input 计数） */
    showCount?: boolean;
    autocomplete?: boolean;
    keyboardType?: 'text' | 'number' | 'idcard' | 'digit';
    prefix?: string;
    suffix?: string;
    formatter?: string;
    /** 引导提示文字（渲染为可点击的"查看示例"链接） */
    guideText?: string;
    isSingle?: boolean;
    dialogTitle?: string;
    confirmText?: string;
    cancelText?: string;
    showSearch?: boolean;
    searchApi?: string;
    searchType?: 'address' | 'company' | 'college' | 'car';
    reqExtraKeys?: ReqExtraKey[];
    valueCustomKey?: string;
    extraResKeys?: string[];
    linkageUrl?: string;
    mapLevel?: number;
    requestConfig?: {
        isShowLoading?: boolean;
        isShowError?: boolean;
        isV2?: boolean;
    };
    startDate?: string;
    endDate?: string;
    dateFormat?: string;
    customSeparator?: string;
    verifyApi?: string;
    mobileFrom?: 'form' | 'storage' | 'fixed';
    mobileKey?: string;
    countTime?: number;
    verifyText?: string;
    reVerifyText?: string;
    maxCount?: number;
    sourceType?: Array<'camera' | 'album'>;
    uploadApi?: string;
    quality?: number;
    fileRemark?: string;
    addExtraParam?: Record<string, any>;
    addIcon?: string;
    deleteIcon?: string;
    min?: number;
    max?: number;
    step?: number;
    activeColor?: string;
    agreementType?: 'single' | 'multi' | 'xiamen' | 'relation';
    taskType?: TaskType;
    taskCategory?: 'TASKS' | 'CUSTOMER_TASK' | 'inline';
    needParams?: string;
    pageId?: string;
    contractType?: string;
    isBackAfterSubmit?: boolean;
    withAntifraud?: boolean;
    needSubmit?: boolean;
    h5link?: string;
    appendageTaskType?: string;
    taxLink?: string;
    authTip?: string;
    productName?: string;
    faceSceneId?: string;
    faceVerifyApi?: string;
    bankOptions?: string[];
    collectCount?: number;
    initWhenCallback?: boolean;
}
export interface ReqExtraKey {
    type: 'address' | 'form';
    key: string;
    sourcePath: string;
}
export interface FieldFormRule {
    /** 规则类型 */
    type: 'regex' | 'logic' | 'required' | 'byteLength' | 'custom';
    /** type=regex 时的正则表达式 */
    regex?: string;
    /** type=logic 时的逻辑表达式 */
    logic?: string;
    /** type=byteLength 时的字节数上限 */
    byteLength?: number;
    /** type=custom 时的自定义校验函数名 */
    validatorKey?: string;
    /**
     * RepeatableRelation（重复项关系）元数据：
     * 仅由列表上下文执行器消费，普通字段逻辑规则行为不变。
     */
    repeatableRelation?: {
        type: 'not-equal';
        fieldKey: string;
        right: {
            scope: 'form';
            businessFieldId: string;
            runtimeKey?: string;
        } | {
            scope: 'item';
            fieldKey: string;
        };
    } | {
        type: 'unique-within-items';
        fieldKey: string;
        includeOptionalFields?: boolean;
        includeHiddenFields?: boolean;
    };
    /** 校验失败提示 */
    message: string;
    /** 触发时机，默认 blur */
    trigger?: 'blur' | 'change' | 'submit';
}
/**
 * CollectionFormRule（集合表单规则）：
 * 只描述可序列化的集合关系，不包含运行时执行器或自定义函数。
 */
export interface CollectionFormRule {
    type: 'collection';
    collectionType: 'unique-within-items';
    /** Compatibility surface（兼容旧消费者的可选字段规则属性）。 */
    regex?: string;
    logic?: string;
    byteLength?: number;
    validatorKey?: string;
    fieldKey: string;
    includeOptionalFields?: boolean;
    includeHiddenFields?: boolean;
    source?: {
        patternId: string;
        patternVersion: string;
    };
    message: string;
    trigger?: 'blur' | 'submit';
}
/** FormRule（表单规则）：字段规则与集合规则的统一可序列化联合。 */
export type FormRule = FieldFormRule | CollectionFormRule;
export interface FieldRelation {
    /** 目标字段 key */
    target: string;
    /** 影响的属性 */
    effect: 'value' | 'visible' | 'disabled' | string;
    /** 联动类型 */
    type: 'local' | 'remote';
    /** type=local 时的逻辑表达式 */
    logic?: string;
    /** type=remote 时的 API ID */
    api?: string;
    /** 触发条件 */
    when?: VisibilityLogic;
}
export type VisibilityLogic = boolean | {
    logic: string;
} | {
    api: string;
} | {
    operator: 'and' | 'or';
    conditions: VisibilityLogic[];
};
export interface OptionItem {
    code: string;
    name: string;
    child?: OptionItem[];
}
export interface FormApi {
    id: string;
    scene: string;
    additionParams?: string;
    extraLogic?: string;
    failback?: string;
    interptor?: string;
    /** API 请求配置（对标设计文档 §3.9） */
    request?: {
        url: string;
        method?: 'GET' | 'POST';
        headers?: Record<string, string>;
        options?: Record<string, any>;
    };
    params?: ApiParam[];
    accessMode?: '0' | '1';
    isAsync?: boolean;
}
export interface ApiParam {
    name: string;
    source: 'fixed' | 'inject' | 'form';
    default?: any;
    key?: string;
}
export interface FormControl {
    value: any;
    showValue?: any;
    visible: boolean;
    disabled: boolean;
    focused: boolean;
    errMsg: string;
    warningMsg: string;
    valueType?: ValueType;
    defaultValue?: any;
    _dirty?: boolean;
    [key: string]: any;
}
export interface FormState {
    [key: string]: FormControl;
}
export interface OldComponent {
    id?: string;
    sourcePath: string;
    defaultShow?: boolean;
    defaultDisable?: boolean;
    defaultValue?: any;
    valueType?: string;
    formItemType?: string;
    showValueLogic?: string;
    required?: boolean;
    requiredMsg?: string;
    frontValidate?: OldRule[];
    warningValidate?: OldRule[];
    serverValidate?: string;
    byteLenth?: number;
    needByteCheck?: boolean;
    byteReminder?: string;
    isExportMsg?: boolean;
    exportErrorTime?: string[];
    isStore?: boolean;
    needDataWhenNotShow?: boolean;
    paybackMap?: string;
    relations?: OldRelation[];
    needInitRelations?: boolean;
    needRelationsWhenNotShow?: boolean;
    isSingle?: boolean;
    initOptions?: OptionItem[];
    defaultSelectCode?: string;
    defaultMultiStepCodes?: string;
    adaptedMultiData?: boolean;
    clearValue?: any;
    clearBoth?: string[];
    searchApi?: string;
    reqExtraKey?: ReqExtraKey[];
    valueCustomKey?: string;
    extraResKeys?: string[];
    uploadApiId?: string;
    maxCount?: number;
    sourceType?: Array<'camera' | 'album'>;
    quality?: number;
    fileRemark?: string;
    addExtraParam?: Record<string, any>;
    addIcon?: string;
    deleteIcon?: string;
    linkageUrl?: string;
    isV2?: boolean;
    requestConfig?: {
        isShowLoading?: boolean;
        isShowError?: boolean;
        isV2?: boolean;
    };
    countTime?: number;
    verifyText?: string;
    reVerifyText?: string;
    startDate?: string;
    endDate?: string;
    extra?: Record<string, any>;
    [key: string]: any;
}
export interface OldRule {
    type: 0 | 1 | '0' | '1';
    reg?: string;
    logic?: string;
    msg: string;
}
export interface OldRelation {
    type: 0 | 1;
    sourcePath?: string;
    field?: string;
    logic?: string;
    api?: string;
}
export interface OldConfigs {
    components: OldComponent[];
    apis?: OldApi[];
    [key: string]: any;
}
export interface OldApi {
    id: string;
    scene?: string;
    additionParams?: string;
    extraLogic?: string;
    failback?: string;
    interptor?: string;
    type?: string;
    is_async?: boolean;
    access_mode?: string;
    reference_name?: string;
    service_reference_name?: string;
    params?: Array<{
        name: string;
        source?: string;
        default?: any;
        required?: boolean;
    }>;
    request?: string;
    [key: string]: any;
}
