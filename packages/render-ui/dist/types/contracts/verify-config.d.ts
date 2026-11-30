/**
 * 验证码配置契约（verifyCode）
 *
 * Schema：`item.props.countTime` / `verifyText` / `maxlength`
 * 发码：仅宿主 `sendVerifyCode`；未注入只跑倒计时 UI，不伪造成功。
 */
export declare const VERIFY_DEFAULTS: {
    readonly countTime: 60;
    readonly maxlength: 6;
    readonly verifyText: "获取验证码";
};
export declare function resolveVerifyCountTime(props?: {
    countTime?: number | null;
} | null): number;
export declare function resolveVerifyMaxlength(props?: {
    maxlength?: number | null;
} | null): number;
export declare function resolveVerifyText(props?: {
    verifyText?: string | null;
} | null): string;
