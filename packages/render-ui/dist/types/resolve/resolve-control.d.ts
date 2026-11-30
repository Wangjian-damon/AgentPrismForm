import { type SupportedControlType } from '../contracts/supported-types';
export type LabControlId = 'input-control' | 'select-control' | 'cascader-control' | 'search-control' | 'address-control' | 'agreement-control' | 'date-control' | 'date-range-control' | 'slider-control' | 'verify-code-control' | 'image-upload-control' | 'file-upload-control' | 'switch-control' | 'radio-group-control' | 'checkbox-group-control' | 'stepper-control' | 'rate-control' | '_unsupported';
export interface ResolveControlResult {
    controlId: LabControlId;
    /** 原始 schema type */
    type: string;
    /** 是否落在白名单 */
    supported: boolean;
    /** 白名单内时的规范化类型 */
    supportedType?: SupportedControlType;
    /** 未支持时的原因码 */
    reason?: 'explicitly_unsupported' | 'unknown_type';
}
/**
 * type → lab 控件 id。
 * 未支持类型绝不映射到 input-control（禁止静默降级）。
 */
export declare function resolveLabControl(type: string): ResolveControlResult;
