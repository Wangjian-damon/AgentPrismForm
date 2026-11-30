import type { FormSchema } from '@agentprismform/core'
export interface IndustryTemplatePack {
  id: string
  industry: string
  industryZh: string
  title: string
  description: string
  theme: Record<string, unknown>
  schema: FormSchema
}
export declare const INDUSTRY_TEMPLATES: IndustryTemplatePack[]
export declare function listIndustryTemplates(): Array<Pick<IndustryTemplatePack, 'id' | 'industry' | 'industryZh' | 'title' | 'description'>>
export declare function getIndustryTemplate(id: string): IndustryTemplatePack | null
