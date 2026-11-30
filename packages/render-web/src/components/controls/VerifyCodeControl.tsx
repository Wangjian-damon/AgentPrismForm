import React, { useEffect, useState } from 'react'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { validateWebCnMobile } from '../../inputExperience'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
  formCore?: any
}

export default function VerifyCodeControl({ item, field, onChange, formCore }: ControlProps) {
  const host = useFormWebHostHandlers()
  const disabled = !!(field && field.disabled) || !!item.disabled
  const [val, setVal] = useState(field?.value == null ? '' : String(field.value))
  const [remain, setRemain] = useState(0)
  const [sending, setSending] = useState(false)
  const [hostError, setHostError] = useState('')
  const countTime = Number(item.props?.countTime) || 60
  const verifyText = item.props?.verifyText || item.props?.reVerifyText || '获取验证码'

  useEffect(() => {
    setVal(field?.value == null || field?.value === '' ? '' : String(field.value))
  }, [field?.value])

  useEffect(() => {
    if (remain <= 0) return undefined
    const timer = setInterval(() => {
      setRemain((n) => (n <= 1 ? 0 : n - 1))
    }, 1000)
    return () => clearInterval(timer)
  }, [remain > 0])

  function resolveBoundMobile(): { hasBoundField: boolean; value: string } {
    const fields = formCore?.fields || {}
    const explicitKey =
      item.props?.mobileKey || item.props?.bindMobileKey || item.props?.phoneFieldKey
    if (explicitKey && explicitKey in fields) {
      return { hasBoundField: true, value: String(fields[explicitKey]?.value ?? '').trim() }
    }
    const candidateKeys = ['mobile', 'phone', 'phoneNumber', 'mobileNo', 'phone_number']
    for (const k of candidateKeys) {
      if (k in fields) {
        return { hasBoundField: true, value: String(fields[k]?.value ?? '').trim() }
      }
    }
    return { hasBoundField: false, value: '' }
  }

  async function onSend() {
    if (disabled || remain > 0 || sending) return
    setHostError('')
    const bound = resolveBoundMobile()
    if (bound.hasBoundField) {
      if (!bound.value) {
        setHostError('请先填写手机号再获取验证码')
        return
      }
      const check = validateWebCnMobile(bound.value, {
        allowInternational: Boolean(item.props?.allowInternational),
      })
      if (!check.valid) {
        setHostError(check.reason || '请先输入有效手机号')
        return
      }
    }
    setSending(true)
    try {
      if (host?.sendVerifyCode) {
        await host.sendVerifyCode({
          item,
          mobile: bound.value || undefined,
        })
      }
      // 未注入宿主：只倒计时，不伪造成功发码
      setRemain(countTime)
    } catch (e: any) {
      setHostError(e?.message || '发送失败')
    } finally {
      setSending(false)
    }
  }

  const btnDisabled = disabled || remain > 0 || sending

  return (
    <div style={{ width: '100%' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, width: '100%' }}>
        <input
          type="text"
          inputMode="numeric"
          value={val}
          placeholder={item.placeholder || '请输入验证码'}
          disabled={disabled}
          maxLength={Number(item.props?.maxlength) || 6}
          onChange={(e) => setVal(e.currentTarget.value)}
          onBlur={() => onChange?.(val.trim(), 'inputBlur')}
          style={{
            flex: 1,
            minWidth: 0,
            border: 'none',
            outline: 'none',
            background: 'transparent',
            color: disabled
              ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
              : 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
            fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
            lineHeight: '24px',
          }}
        />
        <span
          aria-hidden="true"
          style={{
            width: 1,
            height: 16,
            background: 'var(--td-component-stroke, #E7E7E7)',
            flexShrink: 0,
          }}
        />
        <button
          type="button"
          disabled={btnDisabled}
          onClick={() => {
            void onSend()
          }}
          style={{
            flexShrink: 0,
            border: 'none',
            background: 'transparent',
            color: btnDisabled
              ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
              : 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
            fontSize: 16,
            lineHeight: '24px',
            cursor: btnDisabled ? 'not-allowed' : 'pointer',
            padding: 0,
          }}
        >
          {remain > 0 ? `${remain}s` : sending ? '发送中' : verifyText}
        </button>
      </div>
      {hostError ? (
        <div
          style={{
            fontSize: 'var(--td-font-size-body-small, 12px)',
            color: 'var(--td-error-color, #D54941)',
            marginTop: 4,
          }}
        >
          {hostError}
        </div>
      ) : null}
    </div>
  )
}
