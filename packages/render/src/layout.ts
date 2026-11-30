// ═══════════════════════════════════════════════════════════════
// Layout — label position + density presets (shared by all renders)
// ═══════════════════════════════════════════════════════════════

import type { FormTheme } from './theme'

export type LabelPosition = 'top' | 'left'
export type LayoutDensity = 'compact' | 'comfortable'

/** Item-level wins; otherwise theme / default left. */
export function resolveLabelPosition(
  itemPosition?: LabelPosition | null,
  themePosition?: LabelPosition | null,
): LabelPosition {
  if (itemPosition === 'top' || itemPosition === 'left') return itemPosition
  if (themePosition === 'top' || themePosition === 'left') return themePosition
  return 'left'
}

export const LAYOUT_DENSITY: Record<
  LayoutDensity,
  {
    itemPaddingY: number
    itemPaddingX: number
    itemMinHeight: number
    itemGap: number
    controlHeight: number
  }
> = {
  compact: {
    itemPaddingY: 4,
    itemPaddingX: 16,
    itemMinHeight: 32,
    itemGap: 4,
    controlHeight: 28,
  },
  comfortable: {
    itemPaddingY: 14,
    itemPaddingX: 20,
    itemMinHeight: 52,
    itemGap: 12,
    controlHeight: 40,
  },
}

/** Apply density spacing onto a theme (does not mutate). */
export function withLayoutDensity(theme: FormTheme, density: LayoutDensity): FormTheme {
  const d = LAYOUT_DENSITY[density]
  return {
    ...theme,
    spacing: {
      ...theme.spacing,
      itemGap: d.itemGap,
      itemPaddingY: d.itemPaddingY,
      itemPaddingX: d.itemPaddingX,
      itemMinHeight: d.itemMinHeight,
    },
    control: {
      ...theme.control,
      height: d.controlHeight,
    },
  }
}

/** Infer density key from current theme spacing (best-effort). */
export function inferLayoutDensity(theme: FormTheme): LayoutDensity | 'custom' {
  const y = theme.spacing?.itemPaddingY
  if (y === LAYOUT_DENSITY.compact.itemPaddingY) return 'compact'
  if (y === LAYOUT_DENSITY.comfortable.itemPaddingY) return 'comfortable'
  return 'custom'
}
