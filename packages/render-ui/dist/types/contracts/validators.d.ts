/**
 * 金融与通用表单算法级校验契约（零框架依赖）：
 * - GB 11643-1999 18位身份证 Mod-11 真实校验码 + 真实日历日期校验
 * - 银行卡 Luhn Mod-10 算法校验
 * - 中国大陆/国际手机号格式校验
 * - 数值区间（min/max/allowNegative）校验
 * - 日期区间（start <= end / minDate / maxDate / 长期有效）校验
 * - 文件上传体积（maxSizeMB）与扩展名/MIME 前端拦截校验
 */
import { type ModernLocale } from './i18n';
export interface AlgorithmCheckResult {
    valid: boolean;
    reason?: string;
}
/** GB 11643-1999 中国大陆 18 位身份证号真实日期 + Mod-11 校验位验证 */
export declare function validateCnIdcardChecksum(raw: string, opts?: {
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 国际标准 Luhn（Mod-10）银行卡号算法校验 */
export declare function validateBankCardLuhn(raw: string, opts?: {
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 中国大陆手机号 / 可选国际区号手机号校验 */
export declare function validateCnMobile(raw: string, opts?: {
    allowInternational?: boolean;
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 数值范围与负数校验 */
export declare function validateNumericRange(raw: unknown, opts?: {
    min?: number;
    max?: number;
    allowNegative?: boolean;
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 日期区间校验（支持起止比较、minDate/maxDate 及“长期有效”标识） */
export declare function validateDateRangeValue(raw: unknown, opts?: {
    minDate?: string;
    maxDate?: string;
    allowLongTerm?: boolean;
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 前端上传文件体积与格式守卫（在调用 hostHandlers.uploadFile 之前拦截） */
export declare function validateUploadFile(file: {
    name?: string;
    size?: number;
    type?: string;
}, opts?: {
    maxSizeMB?: number;
    accept?: string[];
    locale?: ModernLocale;
}): AlgorithmCheckResult;
/** 根据字段定义自动执行算法级增强校验（供 Modern Render 实时提示，不破坏 FormCore 既有语义） */
export declare function runFieldAlgorithmCheck(item: {
    type?: string;
    key?: string;
    props?: Record<string, any>;
}, value: unknown, locale?: ModernLocale): AlgorithmCheckResult;
