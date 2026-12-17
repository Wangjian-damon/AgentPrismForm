import React, { useEffect, useMemo, useRef, useState } from 'react'
import { z } from 'zod'
import { createIntakeController, type IntakeControllerSnapshot } from '@agentprismform/intent-fill/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'

const LoanLeadSchema = z.object({
  full_name: z.string().min(1).describe('Full Name'),
  mobile: z.string().regex(/^\+?[\d\s\-()]{7,20}$/).describe('Mobile Phone'),
  email: z.string().email().describe('Work Email'),
  monthly_income: z.number().min(0).describe('Monthly Income (USD)'),
  agreement: z.boolean().describe('I accept the credit & privacy authorization'),
})

export function ShadcnZodIntakeForm({ onComplete }: { onComplete: (data: Record<string, unknown>) => void }) {
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  const controller = useMemo(
    () =>
      createIntakeController({
        schema: z.toJSONSchema(LoanLeadSchema),
        onComplete: (res) => onCompleteRef.current(res.data),
      }),
    [],
  )
  const [snap, setSnap] = useState<IntakeControllerSnapshot>(() => controller.getSnapshot())
  const [utterance, setUtterance] = useState('')

  useEffect(() => {
    const off = controller.subscribe(setSnap)
    void controller.actions.start()
    return () => { off(); controller.destroy() }
  }, [controller])

  const fields = snap.state?.allGroups.flatMap((g) => g.fields) ?? []

  return (
    <div className="mx-auto max-w-lg space-y-5 rounded-xl border bg-card p-6 shadow-sm">
      <div className="flex gap-2">
        <Input
          value={utterance}
          onChange={(e) => setUtterance(e.target.value)}
          placeholder="e.g. Alex Chen, 13800138000, alex@acme.io, income 18000"
        />
        <Button type="button" onClick={() => utterance.trim() && controller.actions.ingestText(utterance)}>
          Auto-Fill
        </Button>
      </div>

      <div className="space-y-4">
        {fields.map((f) => (
          <div key={f.key} className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor={f.key}>
                {f.label} {f.required ? <span className="text-destructive">*</span> : null}
              </Label>
              {f.isSovereign ? <Badge variant="outline">Human-Only Red Line</Badge> : null}
              {!f.isSovereign && f.tier === 'verified' ? <Badge variant="secondary">Verified</Badge> : null}
            </div>
            {f.type === 'agreement' || f.type === 'switch' ? (
              <label className="flex items-center gap-2 text-sm">
                <input
                  id={f.key}
                  type="checkbox"
                  checked={Boolean(f.value) && f.value !== '0'}
                  onChange={(e) => controller.actions.editField(f.key, e.target.checked)}
                />
                <span>{f.placeholder || f.label}</span>
              </label>
            ) : (
              <Input
                id={f.key}
                value={f.value == null ? '' : String(f.value)}
                placeholder={f.placeholder}
                onChange={(e) => controller.actions.editField(f.key, e.target.value)}
              />
            )}
            {f.errMsg ? <p className="text-xs text-destructive">{f.errMsg}</p> : null}
          </div>
        ))}
      </div>

      <Button className="w-full" type="button" onClick={() => controller.actions.finalize(true)}>
        Validate &amp; Submit
      </Button>
    </div>
  )
}
