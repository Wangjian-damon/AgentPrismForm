/**
 * 金融表单输入体验契约（零框架依赖，供 Vue / React / 小程序共用）：
 * - 分层键盘类型识别（idcard / digit / number / text）
 * - 输入态实时防呆清洗（不污染 FormCore 原始值）
 * - 展示态视觉分段格式化（手机号 3-4-4 / 银行卡 4-4-4-4 / 身份证 6-8-4）
 * - 只读审阅态（Review Mode）敏感信息脱敏与显隐判定
 */
import { type ModernLocale } from './i18n';
export type ModernKeyboardKind = 'idcard' | 'digit' | 'number' | 'text';
/**
 * 软键盘启用策略：
 * - auto（生产 H5 推荐）：仅 idcard 使用自研 X 键九宫格，number/digit/phone 走原生 inputmode（保留短信验证码自动填充）
 * - always-custom（桌面展示站体验模式）：idcard / digit / number 均弹出内置金融软键盘，便于桌面直观体验
 * - native-only：全走原生键盘 + 实时字符防呆过滤
 */
export type ModernKeyboardPolicy = 'auto' | 'always-custom' | 'native-only';
export interface InputLikeItem {
    key?: string;
    type?: string;
    label?: string;
    props?: {
        keyboardType?: string;
        maxlength?: number;
        decimalPlaces?: number;
        [k: string]: unknown;
    };
}
export declare function resolveModernKeyboardKind(item: InputLikeItem | undefined | null): ModernKeyboardKind;
export declare function shouldUseCustomKeyboard(kind: ModernKeyboardKind, policy?: ModernKeyboardPolicy): boolean;
export declare function getKeyboardMeta(kind: ModernKeyboardKind, locale?: ModernLocale): {
    title: string;
    badge: string;
    extraKey: string;
};
/**
 * 输入态字符防呆清洗：确保回写到 FormCore 的始终是纯净合法原值。
 */
export declare function sanitizeByKeyboardKind(raw: string, kind: ModernKeyboardKind, opts?: {
    maxlength?: number;
    decimalPlaces?: number;
}): string;
/** 展示态视觉分段（仅用于 UI 呈现，绝不写入 FormCore） */
export declare function formatInputDisplayValue(raw: string, item: InputLikeItem | undefined | null): string;
export declare function stripDisplayFormatting(formatted: string, kind: ModernKeyboardKind): string;
/** 判断字段是否属于金融敏感信息（只读审阅态自动提供脱敏保护） */
export declare function isSensitiveField(item: InputLikeItem | undefined | null): boolean;
/** 敏感字段脱敏展示（用于只读审阅态 Review Mode） */
export declare function maskSensitiveValue(raw: string, item: InputLikeItem | undefined | null): string;
