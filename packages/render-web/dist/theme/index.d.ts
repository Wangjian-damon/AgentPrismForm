import React from 'react';
import { type ThemeCssVars } from '@agentprismform/render';
export { defaultFormTheme, tdesignMobileTheme, bankRedTheme, govDarkTheme, themeToCssVars, } from '@agentprismform/render';
export type { FormTheme, ThemeCssVars } from '@agentprismform/render';
export declare const FormThemeCssVarsContext: React.Context<ThemeCssVars>;
export declare function useFormThemeCssVars(): ThemeCssVars;
