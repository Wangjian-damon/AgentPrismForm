/**
 * 验证码配置契约（verifyCode）
 *
 * Schema：`item.props.countTime` / `verifyText` / `maxlength`
 * 发码：仅宿主 `sendVerifyCode`；未注入只跑倒计时 UI，不伪造成功。
 */

export const VERIFY_DEFAULTS = {
  countTime: 60,
  maxlength: 6,
  verifyText: '获取验证码',
} as const

export function resolveVerifyCountTime(props?: {
  countTime?: number | null
} | null): number {
  const n = props?.countTime
  if (typeof n === 'number' && n > 0) return n
  return VERIFY_DEFAULTS.countTime
}

export function resolveVerifyMaxlength(props?: {
  maxlength?: number | null
} | null): number {
  const n = props?.maxlength
  if (typeof n === 'number' && n > 0) return n
  return VERIFY_DEFAULTS.maxlength
}

export function resolveVerifyText(props?: {
  verifyText?: string | null
} | null): string {
  const t = props?.verifyText
  return typeof t === 'string' && t.trim() ? t.trim() : VERIFY_DEFAULTS.verifyText
}
