/**
 * 零框架依赖可嵌入 CIP 2.0 桌面 + 移动 H5 交互组件入口（100% 零 node:* 依赖）。
 * 支持 React / Vue / 原生 HTML / 手机 WebView 5 行代码接入：
 *
 * ```ts
 * import { mountCognitiveIntake, createHttpCognitiveTransport } from '@agentprismform/intent-fill/ui'
 * mountCognitiveIntake(document.getElementById('root')!, {
 *   transport: createHttpCognitiveTransport({ baseUrl: '' }),
 * })
 * ```
 */
import { FormCore } from '@agentprismform/core'
import { registerDefaultFormCoreFactory } from './ui/localTransport'

registerDefaultFormCoreFactory((schema) => new FormCore(schema))

export { fromJsonSchema, isJsonSchema, ensureFormSchema } from './jsonSchemaAdapter'
export type { StandardJsonSchema, FromJsonSchemaOptions } from './jsonSchemaAdapter'
export * from './ui/index'
