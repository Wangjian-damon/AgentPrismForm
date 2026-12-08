/**
 * 纯端侧 / 浏览器 / WebView / React Native / 小程序安全入口（100% 零 node:* 依赖）。
 * 排除仅服务端使用的本地文件持久化 intakeManager.ts 与 mcpEnrichmentClient.ts。
 */
import { FormCore } from '@agentprismform/core'
import { registerDefaultFormCoreFactory } from './ui/localTransport'

registerDefaultFormCoreFactory((schema) => new FormCore(schema))

export { fromJsonSchema, isJsonSchema, ensureFormSchema } from './jsonSchemaAdapter'
export type { StandardJsonSchema, FromJsonSchemaOptions } from './jsonSchemaAdapter'
export * from './types'
export * from './slicer'
export * from './dictionaries'
export * from './adapters'
export * from './planner'
export * from './fastPath'
export * from './session'
export * from './profileVault'
export * from './speedFill'
export * from './cognitive'
export * from './providers'
export * from './ui/transport'
export * from './ui/stateProjection'
export * from './ui/localTransport'
export * from './ui/theme'
export * from './ui/interaction'
export * from './ui/focusDeck'
export * from './ui/proseComposer'
export * from './ui/localVault'
export * from './ui/surfaceCatalog'
export * from './ui/controller'
export * from './ui/mountCognitiveIntake'
