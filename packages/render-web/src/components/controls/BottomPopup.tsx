import React, { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { useFormThemeCssVars } from '../../theme'
import { useWebMessages } from '../../i18n'

export function RightChevron({ disabled }: { disabled?: boolean }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      style={{
        flexShrink: 0,
        marginLeft: 8,
        color: disabled
          ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
          : 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))',
      }}
    >
      <path
        d="M6 3.5L10.5 8L6 12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

interface BottomPopupProps {
  open: boolean
  onClose: () => void
  title?: string
  onConfirm?: () => void
  confirmText?: string
  cancelText?: string
  confirmVisible?: boolean
  ariaLabel?: string
  dataTestId?: string
  children: React.ReactNode
}

/**
 * TDesign Mobile 风格底部弹出层原语 — select / date / address 共用。
 * 通过 Portal 挂载到 document.body，并继承当前表单主题 CSS 变量。
 */
export default function BottomPopup({
  open,
  onClose,
  title,
  onConfirm,
  confirmText,
  cancelText,
  confirmVisible = true,
  ariaLabel,
  dataTestId,
  children,
}: BottomPopupProps) {
  const themeCssVars = useFormThemeCssVars()
  const msg = useWebMessages()
  const resolvedTitle = title ?? msg.selectPlaceholder
  const resolvedConfirm = confirmText ?? msg.confirm
  const resolvedCancel = cancelText ?? msg.cancel

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open || typeof document === 'undefined') return null

  return createPortal(
    <div
      onClick={onClose}
      style={{
        ...(themeCssVars as React.CSSProperties),
        position: 'fixed',
        inset: 0,
        zIndex: 10000,
        background: 'rgba(0, 0, 0, 0.6)',
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'center',
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel || resolvedTitle}
        data-testid={dataTestId}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 500,
          maxHeight: '72vh',
          background: 'var(--td-bg-color-container, #FFFFFF)',
          borderRadius: '12px 12px 0 0',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.12)',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0 16px',
            height: 52,
            flexShrink: 0,
            borderBottom: '1px solid var(--td-component-stroke, #E7E7E7)',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: 16,
              color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
              cursor: 'pointer',
              padding: '4px 0',
            }}
          >
            {resolvedCancel}
          </button>
          <span
            style={{
              fontSize: 17,
              fontWeight: 600,
              color: 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))',
            }}
          >
            {resolvedTitle}
          </span>
          <button
            type="button"
            onClick={() => confirmVisible && onConfirm?.()}
            style={{
              border: 'none',
              background: 'transparent',
              fontSize: 16,
              fontWeight: 600,
              color: 'var(--td-brand-color, #0052D9)',
              cursor: confirmVisible ? 'pointer' : 'default',
              padding: '4px 0',
              visibility: confirmVisible && onConfirm ? 'visible' : 'hidden',
            }}
          >
            {resolvedConfirm}
          </button>
        </div>

        {children}

        <div style={{ height: 'env(safe-area-inset-bottom, 0px)', flexShrink: 0 }} />
      </div>
    </div>,
    document.body,
  )
}
