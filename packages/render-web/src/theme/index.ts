// 主题桥接 — 复用 @agentprismform/render 的主题系统
// form-render-web 全部控件样式走 CSS 变量，作用域收口在表单容器内

import React, { createContext, useContext } from 'react'
import { tdesignMobileTheme, themeToCssVars, type ThemeCssVars } from '@agentprismform/render'

export {
  defaultFormTheme,
  tdesignMobileTheme,
  bankRedTheme,
  govDarkTheme,
  themeToCssVars,
} from '@agentprismform/render'

export type { FormTheme, ThemeCssVars } from '@agentprismform/render'

export const FormThemeCssVarsContext = createContext<ThemeCssVars>(
  themeToCssVars(tdesignMobileTheme),
)

export function useFormThemeCssVars(): ThemeCssVars {
  return useContext(FormThemeCssVarsContext)
}