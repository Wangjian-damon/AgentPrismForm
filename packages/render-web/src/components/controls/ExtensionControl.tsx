import React, { useState } from 'react'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { useWebMessages, type WebUiMessages } from '../../i18n'
import {
  formatWebTaskStatusText,
  isWebTaskCompleted,
  resolveWebTaskMeta,
} from '../../taskRouting'
import { RightChevron } from './BottomPopup'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean; showValue?: string }
  onChange?: (value: any, eventType?: string) => void
  formCore?: any
}

function resolveExtensionNote(type: string, msg: WebUiMessages): string {
  if (type === 'signature') return msg.extensionSignatureHint
  if (type === 'task') return msg.extensionTaskHint
  if (type === 'custom') return msg.extensionCustomHint
  return msg.extensionDefaultHint
}

/**
 * 宿主扩展与外跳任务控件 — 对齐护栏，禁止将 task / signature / custom 静默降级为 Input。
 * 识别 props.taskType / 已知任务 key 后渲染 TDesign Cell 外跳触发行，触发 controlJump / host.launchTask。
 */
export default function ExtensionControl({ item, field, onChange, formCore }: ControlProps) {
  const host = useFormWebHostHandlers()
  const msg = useWebMessages()
  const [launchedNote, setLaunchedNote] = useState('')
  const disabled = !!(field && field.disabled) || !!item?.disabled
  const taskMeta = resolveWebTaskMeta(item)

  if (taskMeta) {
    const completed = isWebTaskCompleted(field)
    const statusText = formatWebTaskStatusText(taskMeta, field)
    const handleLaunch = async () => {
      if (disabled) return
      const payload = {
        key: item.key,
        taskType: taskMeta.taskType,
        taskCategory: taskMeta.taskCategory,
        item,
        field,
      }
      if (formCore && typeof formCore.emit === 'function') {
        formCore.emit('controlJump', payload)
      }
      if (host?.launchTask) {
        try {
          const result = await host.launchTask(payload)
          if (result !== undefined) {
            onChange?.(result, 'taskComplete')
            setLaunchedNote('')
            return
          }
        } catch {
          return
        }
      }
      setLaunchedNote(msg.extensionLaunchedNote(taskMeta.label, taskMeta.taskType))
    }

    return (
      <div style={{ width: '100%' }}>
        <button
          type="button"
          disabled={disabled}
          data-testid={`task-trigger-${taskMeta.taskType}`}
          onClick={() => void handleLaunch()}
          style={{
            width: '100%',
            minHeight: 'var(--fs-control-height, 24px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: 'transparent',
            border: 0,
            padding: 0,
            textAlign: 'left',
            cursor: disabled ? 'not-allowed' : 'pointer',
            fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
            lineHeight: '24px',
          }}
        >
          <span
            style={{
              flex: 1,
              color: disabled
                ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
                : completed
                  ? 'var(--td-text-color-primary, rgba(0, 0, 0, 0.9))'
                  : 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
            }}
          >
            {statusText}
          </span>
          <RightChevron disabled={disabled} />
        </button>
        {launchedNote ? (
          <div
            style={{
              marginTop: 4,
              fontSize: 'var(--td-font-size-body-small, 12px)',
              color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
              lineHeight: '18px',
            }}
          >
            {launchedNote}
          </div>
        ) : null}
      </div>
    )
  }

  const note = resolveExtensionNote(String(item?.type || ''), msg)
  return (
    <div
      data-testid={`extension-placeholder-${item?.type || 'unknown'}`}
      style={{
        padding: '8px 12px',
        borderRadius: 'var(--td-radius-default, 6px)',
        background: 'var(--td-bg-color-page, #F3F3F3)',
        color: 'var(--td-text-color-secondary, rgba(0, 0, 0, 0.6))',
        fontSize: 'var(--td-font-size-body-small, 12px)',
        lineHeight: '18px',
      }}
    >
      {note}
    </div>
  )
}
