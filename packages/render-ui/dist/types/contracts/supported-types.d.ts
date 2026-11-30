/**
 * Lab 已实现（含真实配置可用的最小 stub）的类型白名单。
 * 哈尔滨授信 schema 覆盖：input / select / search / address / agreement。
 */
export declare const SUPPORTED_CONTROL_TYPES: readonly ["input", "textarea", "number", "idcard", "phone", "bankCard", "select", "cascader", "search", "address", "address5", "addressPinyin", "agreement", "date", "dateRange", "slider", "verifyCode", "imageUpload", "fileUpload", "switch", "radioGroup", "checkboxGroup", "stepper", "rate"];
export type SupportedControlType = (typeof SUPPORTED_CONTROL_TYPES)[number];
/**
 * 协议有、但不走 TD 原子控件的类型。
 * 必须走 _unsupported / 扩展壳，禁止静默降级为 input/textarea。
 *
 * - signature / task：宿主原生 / task 包 / webview
 * - list：重复段容器（需 list 运行时）
 * - custom：宿主插槽
 */
export declare const UNSUPPORTED_CONTROL_TYPES: readonly ["custom", "signature", "task", "list"];
export type UnsupportedControlType = (typeof UNSUPPORTED_CONTROL_TYPES)[number];
export declare function isSupportedControlType(type: string): type is SupportedControlType;
export declare function isExplicitlyUnsupported(type: string): type is UnsupportedControlType;
