import React, { useMemo, useRef, useState } from 'react'
import {
  createPreviewAddressFetcher,
  type PreviewFetchLinkageFn,
  type PreviewLinkageOption,
} from '../../addressMock'
import BottomPopup, { RightChevron } from './BottomPopup'
import { useFormWebHostHandlers } from '../../hostHandlers'
import { useWebMessages } from '../../i18n'

type LinkageOption = PreviewLinkageOption
type FetchLinkageFn = PreviewFetchLinkageFn

interface ControlProps {
  item: any
  field?: { value?: any; disabled?: boolean; showValue?: string; province?: string; city?: string; country?: string }
  onChange?: (value: any, eventType?: string, extraFields?: Record<string, any>) => void
  formCore?: any
}

const SPEC_CUT: Record<string, number> = { '710000': 1, '810000': 2, '820000': 2 }

function displayFromField(field?: ControlProps['field']): string {
  const val = field?.value
  if (Array.isArray(val) && val.length) return val.map((v: any) => v.name).join('')
  if (field?.showValue) return String(field.showValue)
  if (val && typeof val === 'object') {
    const parts = [val.province, val.city, val.country].filter(Boolean)
    if (parts.length) return parts.join('')
  }
  if (field?.province) {
    return [field.province, field.city, field.country].filter(Boolean).join('')
  }
  if (typeof val === 'string' && val) return val
  return ''
}

export default function AddressControl({ item, field, onChange, formCore }: ControlProps) {
  const host = useFormWebHostHandlers()
  const msg = useWebMessages()
  const disabled = !!field?.disabled || !!item.disabled || !!item.readonly
  const hasMapShortcut = item.props?.taskType === 'map'
  const mapLevel = Number(item.props?.mapLevel) || 3
  const url = item.props?.linkageUrl || 'service/geo_code'
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [failedRequest, setFailedRequest] = useState<{ parentCode: string; trail: LinkageOption[] } | null>(null)
  const [hasFinish, setHasFinish] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [dataList, setDataList] = useState<LinkageOption[]>([])
  const [textList, setTextList] = useState<LinkageOption[]>([{ adcode: '', name: '请选择' }])
  const listMap = useRef(new Map<string, LinkageOption[]>())
  const requestSequence = useRef(0)
  const previewFetcher = useMemo(() => createPreviewAddressFetcher(item.initOptions), [item.initOptions])

  const display = displayFromField(field)
  const crumbs = textList.slice(0, mapLevel)

  function getFetcher(): FetchLinkageFn {
    if (formCore?._linkageFetcher) return formCore._linkageFetcher
    if (host?.loadAddressChildren) {
      return async (params, reqUrl) => {
        const parentCode =
          params.town_code || params.district_code || params.city_code || params.province_code || ''
        const level = params.district_code ? 3 : params.city_code ? 2 : params.province_code ? 1 : 0
        const rows = await host.loadAddressChildren!(
          parentCode ? { value: parentCode } : null,
          { item, url: reqUrl || url, level, path: [] },
        )
        return {
          data: (rows || []).map((r) => ({ adcode: String(r.value), name: String(r.label) })),
        }
      }
    }
    return previewFetcher
  }

  async function loadOptions(parentCode: string, trail: LinkageOption[]) {
    const requestId = ++requestSequence.current
    setFailedRequest(null)
    const cached = listMap.current.get(parentCode)
    if (cached) {
      setDataList(cached)
      setLoading(false)
      return
    }
    setDataList([])
    setLoading(true)
    const selected = trail.filter((i) => i.adcode)
    const params = {
      province_code: selected[0]?.adcode || '',
      city_code: selected[1]?.adcode || '',
      district_code: selected[2]?.adcode || '',
    }
    try {
      const res = await getFetcher()(params, url)
      if (requestId !== requestSequence.current) return
      if (res.data === null && selected.length) {
        confirmSelection(selected)
        return
      }
      const list = res.data || []
      setDataList(list)
      if (list.length > 0) listMap.current.set(parentCode, list)
    } catch {
      if (requestId === requestSequence.current) setFailedRequest({ parentCode, trail })
    } finally {
      if (requestId === requestSequence.current) setLoading(false)
    }
  }

  function closePanel() {
    requestSequence.current++
    setOpen(false)
  }

  function openPanel() {
    if (disabled) return
    setCurrentIndex(0)
    const val = field?.value
    if (Array.isArray(val) && val.length && val[0]?.code) {
      const next = val.map((v: any) => ({ adcode: v.code, name: v.name }))
      setTextList(next)
      setHasFinish(next.length >= 2)
    } else {
      setTextList([{ adcode: '', name: '请选择' }])
      setHasFinish(false)
    }
    setOpen(true)
    void loadOptions('root', [])
  }

  function confirmSelection(selectedOverride?: LinkageOption[]) {
    const selected = (selectedOverride || textList).filter((i) => i.adcode)
    if (selected.length === 0) return
    const result = selected.map((i) => ({ code: i.adcode, name: i.name }))
    const addr = { showValue: '', province_code: '', province: '', city_code: '', city: '', country_code: '', country: '' }
    result.forEach((row, idx) => {
      addr.showValue += row.name
      if (idx === 0) {
        addr.province_code = row.code
        addr.province = row.name
      }
      if (idx === 1) {
        addr.city_code = row.code
        addr.city = row.name
      }
      if (idx === 2) {
        addr.country_code = row.code
        addr.country = row.name
      }
    })
    onChange?.(result, 'pickChange', addr)
    closePanel()
  }

  function selectItem(opt: LinkageOption) {
    if (loading || !opt.adcode) return
    const ntl = [...textList]
    ntl[currentIndex] = opt

    const limit = Math.min(mapLevel, SPEC_CUT[ntl[0]?.adcode] ?? mapLevel)
    if (currentIndex < limit - 1) {
      ntl[currentIndex + 1] = { adcode: '', name: '' }
      ntl.splice(currentIndex + 2)
    }
    const nextIndex = currentIndex + 1
    const sliced = ntl.slice(0, limit)
    setCurrentIndex(nextIndex)
    setTextList(sliced)

    const filled = sliced.filter((i) => i.adcode)
    if (filled.length >= limit) {
      setHasFinish(true)
      confirmSelection(filled)
      return
    }

    void loadOptions(opt.adcode, sliced)
  }

  function selectCrumb(index: number) {
    setCurrentIndex(index)
    setHasFinish(false)
    const truncated = textList.slice(0, index + 1)
    if (!truncated[index].adcode) truncated[index] = { adcode: '', name: '请选择' }
    setTextList(truncated)
    const parent = truncated.slice(0, index)
    void loadOptions(parent[index - 1]?.adcode || 'root', parent)
  }

  async function triggerMapShortcut(event: React.MouseEvent) {
    event.stopPropagation()
    if (disabled) return
    const payload = {
      key: item.key,
      taskType: 'map',
      taskCategory: String(item.props?.taskCategory || 'TASKS'),
      item,
      field,
    }
    formCore?.emit?.('controlJump', payload)
    if (host?.launchTask) {
      try {
        const res = await host.launchTask(payload)
        if (res !== undefined) {
          if (typeof formCore?.setControlData === 'function') {
            formCore.setControlData(item.key, res, { skipJump: true })
          } else {
            onChange?.(res, 'pickChange')
          }
        }
      } catch {
        /* 忽略取消 */
      }
    }
  }

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={openPanel}
        style={{
          background: 'transparent',
          border: 0,
          padding: 0,
          textAlign: 'left',
          flex: 1,
          minWidth: 0,
          minHeight: 'var(--fs-control-height, 24px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          fontSize: 'var(--fs-control-font-size, var(--td-font-size-body-large, 16px))',
          lineHeight: '24px',
          cursor: disabled ? 'not-allowed' : 'pointer',
        }}
      >
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
            color: disabled
              ? 'var(--fs-control-disabled-color, var(--td-text-color-disabled, rgba(0, 0, 0, 0.26)))'
              : display
                ? 'var(--fs-control-color, var(--td-text-color-primary, rgba(0, 0, 0, 0.9)))'
                : 'var(--fs-control-placeholder-color, var(--td-text-color-placeholder, rgba(0, 0, 0, 0.4)))',
          }}
        >
          {display || item.placeholder || msg.selectAddressPlaceholder}
        </span>
        <RightChevron disabled={disabled} />
      </button>
      {hasMapShortcut && (
        <button
          type="button"
          disabled={disabled}
          onClick={(event) => void triggerMapShortcut(event)}
          style={{
            flexShrink: 0,
            border: 0,
            borderRadius: 4,
            padding: '2px 8px',
            fontSize: 12,
            lineHeight: '20px',
            background: 'var(--td-brand-color-light, #f2f3ff)',
            color: disabled
              ? 'var(--td-text-color-disabled, rgba(0, 0, 0, 0.26))'
              : 'var(--td-brand-color, var(--fs-color-primary, #0052D9))',
            cursor: disabled ? 'not-allowed' : 'pointer',
          }}
        >
          {msg.mapPicker}
        </button>
      )}
      </div>

      <BottomPopup
        open={open}
        onClose={closePanel}
        title={msg.selectAddressTitle}
        ariaLabel={msg.selectAddressTitle}
        onConfirm={() => hasFinish && confirmSelection()}
        confirmVisible={hasFinish}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            padding: '6px 16px',
            minHeight: 40,
            borderBottom: '1px solid var(--td-component-stroke, #E7E7E7)',
            overflowX: 'auto',
            whiteSpace: 'nowrap',
            flexShrink: 0,
          }}
        >
          {crumbs.map((t, idx) => (
            <React.Fragment key={idx}>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background:
                    idx === currentIndex || !t.adcode || idx >= currentIndex
                      ? '#fff'
                      : 'var(--td-brand-color, #0052D9)',
                  border: '1px solid var(--td-brand-color, #0052D9)',
                  flexShrink: 0,
                }}
              />
              <button
                type="button"
                onClick={() => t.adcode && selectCrumb(idx)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: 14,
                  fontWeight: 500,
                  margin: '0 4px',
                  color:
                    idx === currentIndex
                      ? 'var(--td-brand-color, #0052D9)'
                      : t.adcode
                        ? 'var(--td-text-color-primary, rgba(0,0,0,0.9))'
                        : 'var(--td-text-color-placeholder, rgba(0,0,0,0.4))',
                  cursor: t.adcode ? 'pointer' : 'default',
                  maxWidth: 80,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  padding: 0,
                }}
              >
                {t.adcode ? t.name : msg.selectPlaceholder}
              </button>
              {idx < crumbs.length - 1 && (
                <span
                  style={{
                    width: 14,
                    height: 1,
                    background:
                      t.adcode && idx < currentIndex
                        ? 'var(--td-brand-color, #0052D9)'
                        : 'var(--td-component-stroke, #E7E7E7)',
                    flexShrink: 0,
                  }}
                />
              )}
            </React.Fragment>
          ))}
        </div>

        <div style={{ overflowY: 'auto', flex: 1, position: 'relative', minHeight: 160 }}>
          {loading && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 2,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: 'rgba(255,255,255,0.75)',
                color: 'var(--td-brand-color, #0052D9)',
                fontSize: 13,
              }}
            >
              {msg.loading}
            </div>
          )}
          {dataList.map((opt) => {
            const selected = textList[currentIndex]?.adcode === opt.adcode
            return (
              <button
                key={opt.adcode}
                type="button"
                onClick={() => selectItem(opt)}
                style={{
                  display: 'flex',
                  width: '100%',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '14px 20px',
                  border: 'none',
                  background: selected ? 'var(--td-brand-color-light, #f2f3ff)' : 'transparent',
                  fontSize: 15,
                  lineHeight: '22px',
                  cursor: 'pointer',
                  color: selected
                    ? 'var(--td-brand-color, #0052D9)'
                    : 'var(--td-text-color-primary, rgba(0,0,0,0.9))',
                  fontWeight: selected ? 600 : 400,
                  textAlign: 'left',
                }}
              >
                <span>{opt.name}</span>
                {selected ? <span aria-hidden="true">✓</span> : null}
              </button>
            )
          })}
          {failedRequest && (
            <div role="alert" style={{ padding: 16, fontSize: 14, color: 'var(--td-error-color, #D54941)' }}>
              {msg.addressLoadFailed}{' '}
              <button
                type="button"
                onClick={() => void loadOptions(failedRequest.parentCode, failedRequest.trail)}
                style={{
                  border: '1px solid var(--td-brand-color, #0052D9)',
                  background: 'transparent',
                  color: 'var(--td-brand-color, #0052D9)',
                  borderRadius: 4,
                  padding: '2px 10px',
                  cursor: 'pointer',
                }}
              >
                {msg.retry}
              </button>
            </div>
          )}
          {!loading && !failedRequest && dataList.length === 0 && (
            <div
              style={{
                padding: '30px 0',
                textAlign: 'center',
                color: 'var(--td-text-color-placeholder, rgba(0,0,0,0.4))',
                fontSize: 14,
              }}
            >
              {msg.noData}
            </div>
          )}
        </div>
      </BottomPopup>
    </div>
  )
}
