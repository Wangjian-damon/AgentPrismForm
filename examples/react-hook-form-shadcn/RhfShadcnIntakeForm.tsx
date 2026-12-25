import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import {
  createIntakeController,
  type IntakeControllerSnapshot,
  type StandardJsonSchema,
} from '@agentprismform/intent-fill/browser'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

const OnboardingSchema = z.object({
  full_name: z.string().min(1).describe('Full Name'),
  email: z.string().email().describe('Work Email'),
  company: z.string().min(1).describe('Company Name'),
  agreement: z.boolean().describe('I confirm the privacy terms'),
})
type OnboardingValues = z.infer<typeof OnboardingSchema>

function buildSovereignJsonSchema(): StandardJsonSchema {
  const base = z.toJSONSchema(OnboardingSchema) as StandardJsonSchema
  return {
    ...base,
    properties: {
      ...(base.properties || {}),
      agreement: {
        type: 'boolean',
        title: 'I confirm the privacy terms',
        'x-prism-type': 'agreement',
      },
    },
  }
}

export function RhfShadcnIntakeForm({ onSubmit }: { onSubmit: (values: OnboardingValues) => void }) {
  const { register, setValue, handleSubmit } = useForm<OnboardingValues>({
    defaultValues: { full_name: '', email: '', company: '', agreement: false },
  })
  const controller = useMemo(
    () => createIntakeController({ schema: buildSovereignJsonSchema() }),
    [],
  )
  const lastSyncedRef = useRef<Record<string, unknown>>({})
  const [snap, setSnap] = useState<IntakeControllerSnapshot>(() => controller.getSnapshot())
  const [utterance, setUtterance] = useState('')

  useEffect(() => {
    const off = controller.subscribe((next) => {
      setSnap(next)
      for (const g of next.state?.allGroups ?? []) {
        for (const f of g.fields) {
          if (f.isSovereign) continue
          if (f.value !== undefined && f.value !== null && f.value !== '' && lastSyncedRef.current[f.key] !== f.value) {
            lastSyncedRef.current[f.key] = f.value
            setValue(f.key as keyof OnboardingValues, f.value as never, { shouldValidate: true })
          }
        }
      }
    })
    void controller.actions.start()
    return () => { off(); controller.destroy() }
  }, [controller, setValue])

  const fields = snap.state?.allGroups.flatMap((g) => g.fields) ?? []

  return (
    <form className="mx-auto max-w-lg space-y-4" onSubmit={handleSubmit(onSubmit)}>
      <div className="flex gap-2">
        <Input
          value={utterance}
          onChange={(e: React.ChangeEvent<HTMLInputElement>) => setUtterance(e.target.value)}
          placeholder="Say or paste: Alex Chen, alex@acme.io, Acme Labs"
        />
        <Button type="button" onClick={() => utterance.trim() && controller.actions.ingestText(utterance)}>
          AI Fill
        </Button>
      </div>
      {fields.map((f) => {
        const reg = register(f.key as keyof OnboardingValues, {
          onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
            const val = e.target.type === 'checkbox' ? e.target.checked : e.target.value
            lastSyncedRef.current[f.key] = val
            void controller.actions.editField(f.key, val)
          },
        })
        return (
          <div key={f.key} className="space-y-1">
            <label className="text-sm font-medium">
              {f.label} {f.isSovereign ? <span className="text-xs text-amber-600">(Human-Only Red Line)</span> : null}
            </label>
            {f.type === 'agreement' || f.type === 'switch' ? (
              <input type="checkbox" {...reg} />
            ) : (
              <Input {...reg} placeholder={f.placeholder} />
            )}
          </div>
        )
      })}
      <Button type="submit" className="w-full">Submit</Button>
    </form>
  )
}
