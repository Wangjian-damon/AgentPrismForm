# React Hook Form + Shadcn/UI + AgentPrismForm Headless Intake

Bridge `createIntakeController()` into an existing **React Hook Form** (`useForm`) + **Zod v4** + **Shadcn/UI** form without rewriting your fields or styling.

```bash
npm install react-hook-form zod @agentprismform/intent-fill
```

Drop [`RhfShadcnIntakeForm.tsx`](./RhfShadcnIntakeForm.tsx) into any Next.js or Vite + Shadcn project. Verified facts sync into RHF via `setValue`, while Sovereign Red Line fields (agreements/signatures) remain strictly human-checked.
