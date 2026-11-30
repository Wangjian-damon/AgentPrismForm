import React, { useEffect, useRef, useState } from 'react'
import { FormCore, type FormSchema } from '@agentprismform/core'
import { createFormRenderState, type ResolvedFormGroup } from '@agentprismform/render'

interface Props {
  schema: FormSchema
  onSubmit: (data: Record<string, unknown>) => void
}

/**
 * 100% Headless BYO-UI Renderer (~65 lines):
 * Replace the native <input>/<select>/<button> below with Shadcn, Ant Design, MUI, or your internal UI kit.
 */
export function HeadlessFormRenderer({ schema, onSubmit }: Props) {
  const coreRef = useRef<FormCore | null>(null)
  const [fields, setFields] = useState<Record<string, any>>({})
  const [groups, setGroups] = useState<ResolvedFormGroup[]>([])

  useEffect(() => {
    const mem = new Map<string, any>()
    const core = new FormCore(structuredClone(schema), {
      get: (k) => mem.get(k),
      set: (k, v) => mem.set(k, v),
      remove: (k) => mem.delete(k),
    })
    coreRef.current = core

    const sync = () => {
      const nextFields: Record<string, any> = {}
      for (const k of Object.keys(core.fields)) nextFields[k] = { ...core.fields[k] }
      setFields(nextFields)
      setGroups(createFormRenderState(schema, nextFields, { excludeTaskAndAgreement: false }).groups)
    }

    core.init({}).then(() => {
      core.on('afterChange', sync)
      sync()
    })
    return () => { core.off('afterChange', sync) }
  }, [schema])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const core = coreRef.current
    if (!core) return
    if (!core.validateAll()) {
      const firstErr = document.querySelector('[data-has-error="1"]') as HTMLElement | null
      firstErr?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    onSubmit(core.collectFormData({ skipVerify: true }))
  }

  return (
    <form onSubmit={handleSubmit}>
      {groups.map((grp) => (
        <fieldset key={grp.key}>
          {grp.title && <legend>{grp.title}</legend>}
          {grp.items.map((item) => {
            const f = fields[item.key]
            if (!f || f.visible === false) return null
            return (
              <div key={item.key} data-field-key={item.key} data-has-error={f.errMsg ? '1' : undefined}>
                <label>{item.required ? '* ' : ''}{item.label}</label>
                {/* Swap with your design system components by item.type */}
                <input
                  value={f.value ?? ''}
                  disabled={Boolean(f.disabled)}
                  placeholder={item.placeholder}
                  onChange={(e) =>
                    coreRef.current?.setControlData(item.key, e.target.value, { skipVerify: !f.errMsg })
                  }
                  onBlur={(e) =>
                    coreRef.current?.setControlData(item.key, e.target.value, { eventType: 'inputBlur' })
                  }
                />
                {f.errMsg && <p role="alert">{f.errMsg}</p>}
              </div>
            )
          })}
        </fieldset>
      ))}
      <button type="submit">Submit</button>
    </form>
  )
}
