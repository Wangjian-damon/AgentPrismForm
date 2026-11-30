import React, { useMemo, useState } from 'react'
import type { FormSchema } from '@agentprismform/core'
import { FormRender } from '@agentprismform/render-web'
import eventSchema from '../../packages/templates/schemas/event-registration.schema.json'

export function App() {
  const schema = eventSchema as unknown as FormSchema
  const [status, setStatus] = useState('')

  const hostHandlers = useMemo(
    () => ({
      async sendVerifyCode({ item, formValues }: any) {
        const mobileKey = item?.props?.mobileKey || 'mobile'
        await fetch('/api/sms/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mobile: formValues?.[mobileKey] }),
        })
      },
      async uploadFile(file: { raw?: File; name?: string }) {
        const body = new FormData()
        if (file.raw) body.append('file', file.raw)
        const res = await fetch('/api/files/upload', { method: 'POST', body })
        return res.json()
      },
      async searchSuggest(query: string) {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`)
        return res.json()
      },
    }),
    [],
  )

  async function handleSubmit(data: Record<string, unknown>) {
    setStatus('Submitting…')
    const res = await fetch(schema.submitApi || '/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Idempotency-Key': `sub_${Date.now()}` },
      body: JSON.stringify({ storageKey: schema.storageKey, data }),
    })
    setStatus(res.ok ? 'Submitted ✓' : `Submit failed (HTTP ${res.status})`)
  }

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: 16 }}>
      <FormRender
        schema={schema}
        hostHandlers={hostHandlers}
        onSubmit={handleSubmit}
      />
      {status && <p style={{ textAlign: 'center', color: '#0f52ba' }}>{status}</p>}
    </div>
  )
}
