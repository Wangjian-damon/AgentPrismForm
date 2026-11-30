import React, { useEffect, useRef, useState } from 'react'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { validateWebUploadFile } from '../../inputExperience'
import { useWebLocale, useWebMessages } from '../../i18n'

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean }
  onChange?: (value: any, eventType?: string) => void
}

function normalizeUrls(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string' && v) return [v]
  return []
}

export default function ImageUploadControl({ item, field, onChange }: ControlProps) {
  const locale = useWebLocale()
  const msg = useWebMessages()
  const host = useFormWebHostHandlers()
  const disabled = !!(field && field.disabled) || !!item.disabled
  const maxCount = Number(item.props?.maxCount) || 1
  const maxSizeMB = typeof item.props?.maxSizeMB === 'number' ? item.props.maxSizeMB : 10
  const acceptList: string[] | undefined = Array.isArray(item.props?.accept)
    ? item.props.accept
    : typeof item.props?.accept === 'string' && item.props.accept
      ? item.props.accept.split(',').map((s: string) => s.trim()).filter(Boolean)
      : undefined
  const [urls, setUrls] = useState<string[]>(normalizeUrls(field?.value))
  const [busy, setBusy] = useState(false)
  const [hostError, setHostError] = useState('')
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setUrls(normalizeUrls(field?.value))
  }, [field?.value])

  const canAdd = urls.length < maxCount && !disabled && !busy

  async function applyFiles(files: File[]) {
    if (!files.length || disabled) return
    setHostError('')
    const room = maxCount - urls.length
    const slice = files.slice(0, Math.max(0, room))
    if (!slice.length) return

    for (const file of slice) {
      const check = validateWebUploadFile(
        { name: file.name, size: file.size, type: file.type },
        { maxSizeMB, accept: acceptList, locale },
      )
      if (!check.valid) {
        setHostError(check.reason || msg.uploadImageInvalid)
        return
      }
    }

    setBusy(true)
    try {
      let nextUrls: string[]
      if (host?.uploadFile) {
        const uploaded: string[] = []
        for (const file of slice) {
          const res = await host.uploadFile(
            { name: file.name, size: file.size, raw: file },
            { item },
          )
          if (!res?.url) throw new Error(msg.uploadMissingUrl)
          uploaded.push(res.url)
        }
        nextUrls = [...urls, ...uploaded]
      } else {
        // 未注入宿主：仅本地预览，不伪造成功调用 uploadApi
        nextUrls = [...urls, ...slice.map((file) => URL.createObjectURL(file))]
      }
      setUrls(nextUrls)
      onChange?.(nextUrls, 'pickChange')
    } catch (e: any) {
      setHostError(e?.message || msg.uploadFailed)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ width: '100%', paddingTop: 4 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {urls.map((url, index) => (
          <div
            key={`${url}-${index}`}
            style={{
              position: 'relative',
              width: 80,
              height: 80,
              borderRadius: 'var(--td-radius-default, 6px)',
              overflow: 'hidden',
              background: 'var(--td-bg-color-page, #F3F3F3)',
            }}
          >
            <img
              src={url}
              alt=""
              onClick={() => setLightboxUrl(url)}
              style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', cursor: 'zoom-in' }}
            />
            {!disabled && (
              <button
                type="button"
                aria-label={msg.uploadDeleteAria}
                onClick={() => {
                  const next = urls.filter((_, i) => i !== index)
                  setUrls(next)
                  onChange?.(next, 'pickChange')
                }}
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  width: 20,
                  height: 20,
                  border: 'none',
                  borderRadius: '0 0 0 6px',
                  background: 'rgba(0,0,0,.55)',
                  color: '#fff',
                  fontSize: 13,
                  lineHeight: '20px',
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                ×
              </button>
            )}
          </div>
        ))}
        {canAdd && (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            style={{
              width: 80,
              height: 80,
              border: 0,
              borderRadius: 'var(--td-radius-default, 6px)',
              background: 'var(--td-bg-color-page, #F3F3F3)',
              color: 'var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4))',
              fontSize: 24,
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
            }}
          >
            <span style={{ lineHeight: 1 }}>+</span>
            <span style={{ fontSize: 12, lineHeight: 1 }}>
              {busy ? '…' : item.placeholder || msg.uploadText}
            </span>
          </button>
        )}
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={maxCount > 1}
          hidden
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files || [])
            e.currentTarget.value = ''
            void applyFiles(files)
          }}
        />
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
      {lightboxUrl ? (
        <div
          role="dialog"
          aria-label={msg.uploadPreviewAria}
          onClick={() => setLightboxUrl(null)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.85)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
          }}
        >
          <img
            src={lightboxUrl}
            alt={msg.uploadPreviewAlt}
            style={{ maxWidth: '100%', maxHeight: '85vh', borderRadius: 10, objectFit: 'contain' }}
          />
        </div>
      ) : null}
    </div>
  )
}
