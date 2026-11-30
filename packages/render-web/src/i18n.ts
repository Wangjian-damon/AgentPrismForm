import React, { useContext } from 'react'
import {
  getWebMessages,
  normalizeWebLocale,
  type WebLocale,
  type WebUiMessages,
} from './i18nMessages'

export { getWebMessages, normalizeWebLocale }
export type { WebLocale, WebUiMessages }

export const FormWebLocaleContext = React.createContext<WebLocale>('zh-CN')

export function useWebLocale(): WebLocale {
  return normalizeWebLocale(useContext(FormWebLocaleContext))
}

export function useWebMessages(): WebUiMessages {
  return getWebMessages(useWebLocale())
}
