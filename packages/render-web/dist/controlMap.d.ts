/**
 * form-render-web 控件类型 → 组件名映射
 * 与 Vue TYPE_MAP 对齐；供 FormItem 与单测共用。
 */
export type WebControlName = 'InputControl' | 'SelectControl' | 'CascaderControl' | 'AddressControl' | 'SearchControl' | 'AgreementControl' | 'ListControl' | 'DateControl' | 'VerifyCodeControl' | 'ImageUploadControl' | 'FileUploadControl' | 'SliderControl' | 'SwitchControl' | 'ChoiceGroupControl' | 'StepperControl' | 'RateControl' | 'ExtensionControl';
/** 表单控件类型到 Web 控件组件名 */
export declare const CONTROL_MAP: Record<string, WebControlName>;
export declare function resolveWebControlName(type: string): WebControlName;
