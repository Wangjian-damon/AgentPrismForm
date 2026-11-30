import React from 'react';
import { getWebMessages, normalizeWebLocale, type WebLocale, type WebUiMessages } from './i18nMessages';
export { getWebMessages, normalizeWebLocale };
export type { WebLocale, WebUiMessages };
export declare const FormWebLocaleContext: React.Context<WebLocale>;
export declare function useWebLocale(): WebLocale;
export declare function useWebMessages(): WebUiMessages;
