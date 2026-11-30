import type { FormSchema } from '@agentprismform/core'
export interface IndustryTemplatePack {
  id: string
  industry: string
  industryZh: string
  title: string
  titleEn: string
  description: string
  descriptionEn: string
  theme: Record<string, unknown>
  themeEn: Record<string, unknown>
  schema: FormSchema
  schemaEn: FormSchema
}
export declare const INDUSTRY_TEMPLATES: IndustryTemplatePack[]
export declare function listIndustryTemplates(): Array<Pick<IndustryTemplatePack, 'id' | 'industry' | 'industryZh' | 'title' | 'titleEn' | 'description' | 'descriptionEn'>>
export declare function getIndustryTemplate(id: string, locale?: 'zh-CN' | 'en-US'): IndustryTemplatePack | null
