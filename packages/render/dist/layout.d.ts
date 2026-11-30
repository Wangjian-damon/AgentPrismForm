import type { FormTheme } from './theme';
export type LabelPosition = 'top' | 'left';
export type LayoutDensity = 'compact' | 'comfortable';
/** Item-level wins; otherwise theme / default left. */
export declare function resolveLabelPosition(itemPosition?: LabelPosition | null, themePosition?: LabelPosition | null): LabelPosition;
export declare const LAYOUT_DENSITY: Record<LayoutDensity, {
    itemPaddingY: number;
    itemPaddingX: number;
    itemMinHeight: number;
    itemGap: number;
    controlHeight: number;
}>;
/** Apply density spacing onto a theme (does not mutate). */
export declare function withLayoutDensity(theme: FormTheme, density: LayoutDensity): FormTheme;
/** Infer density key from current theme spacing (best-effort). */
export declare function inferLayoutDensity(theme: FormTheme): LayoutDensity | 'custom';
