import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Button, Checkbox, Form, Input, Space, Tag } from 'antd'
import {
  createIntakeController,
  type IntakeControllerSnapshot,
  type StandardJsonSchema,
} from '@agentprismform/intent-fill/browser'

const jsonSchema: StandardJsonSchema = {
  type: 'object',
  title: 'Vendor Application',
  required: ['company_name', 'contact_email', 'consent'],
  properties: {
    company_name: { type: 'string', title: 'Company Name' },
    contact_email: { type: 'string', format: 'email', title: 'Contact Email' },
    contact_phone: { type: 'string', format: 'tel', title: 'Contact Phone' },
    consent: { type: 'boolean', title: 'Confirm compliance policy', 'x-prism-type': 'agreement' },
  },
}

export function AntdV5IntakeForm({ onComplete }: { onComplete: (data: Record<string, unknown>) => void }) {
  const [form] = Form.useForm()
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete
  const lastSyncedRef = useRef<Record<string, unknown>>({})

  const controller = useMemo(
    () => createIntakeController({ schema: jsonSchema, onComplete: (res) => onCompleteRef.current(res.data) }),
    [],
  )
  const [snap, setSnap] = useState<IntakeControllerSnapshot>(() => controller.getSnapshot())
  const [utterance, setUtterance] = useState('')

  useEffect(() => {
    const off = controller.subscribe((next) => {
      setSnap(next)
      const patch: Record<string, unknown> = {}
      for (const g of next.state?.allGroups ?? []) {
        for (const f of g.fields) {
          if (f.isSovereign) continue
          if (f.value !== undefined && f.value !== null && f.value !== '' && lastSyncedRef.current[f.key] !== f.value) {
            lastSyncedRef.current[f.key] = f.value
            patch[f.key] = f.value
          }
        }
      }
      if (Object.keys(patch).length > 0) form.setFieldsValue(patch)
    })
    void controller.actions.start()
    return () => { off(); controller.destroy() }
  }, [controller, form])

  const fields = snap.state?.allGroups.flatMap((g) => g.fields) ?? []

  return (
    <Space direction="vertical" style={{ width: '100%', maxWidth: 520 }} size="middle">
      <Space.Compact style={{ width: '100%' }}>
        <Input
          value={utterance}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUtterance(e.target.value)}
          placeholder="Paste vendor info: Acme Labs, ops@acme.io, 13800138000"
        />
        <Button type="primary" onClick={() => utterance.trim() && controller.actions.ingestText(utterance)}>
          AI Auto-Fill
        </Button>
      </Space.Compact>
      <Form
        form={form}
        layout="vertical"
        onValuesChange={(changed: Record<string, unknown>) => {
          for (const [k, v] of Object.entries(changed)) {
            lastSyncedRef.current[k] = v
            void controller.actions.editField(k, v)
          }
        }}
        onFinish={() => void controller.actions.finalize(true)}
      >
        {fields.map((f) => (
          <Form.Item
            key={f.key}
            name={f.key}
            label={
              <Space size={6}>
                <span>{f.label}</span>
                {f.isSovereign ? <Tag color="orange">Human-Only Red Line</Tag> : null}
                {!f.isSovereign && f.tier === 'verified' ? <Tag color="green">Verified</Tag> : null}
              </Space>
            }
            valuePropName={f.type === 'agreement' || f.type === 'switch' ? 'checked' : 'value'}
            validateStatus={f.errMsg ? 'error' : undefined}
            help={f.errMsg || undefined}
          >
            {f.type === 'agreement' || f.type === 'switch' ? <Checkbox>{f.label}</Checkbox> : <Input />}
          </Form.Item>
        ))}
        <Button type="primary" htmlType="submit" block>Validate &amp; Submit</Button>
      </Form>
    </Space>
  )
}
