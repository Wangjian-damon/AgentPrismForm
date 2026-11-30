"use strict";
// ═══════════════════════════════════════════════════════════════
// Layout — label position + density presets (shared by all renders)
// ═══════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.LAYOUT_DENSITY = void 0;
exports.resolveLabelPosition = resolveLabelPosition;
exports.withLayoutDensity = withLayoutDensity;
exports.inferLayoutDensity = inferLayoutDensity;
/** Item-level wins; otherwise theme / default left. */
function resolveLabelPosition(itemPosition, themePosition) {
    if (itemPosition === 'top' || itemPosition === 'left')
        return itemPosition;
    if (themePosition === 'top' || themePosition === 'left')
        return themePosition;
    return 'left';
}
exports.LAYOUT_DENSITY = {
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
};
/** Apply density spacing onto a theme (does not mutate). */
function withLayoutDensity(theme, density) {
    const d = exports.LAYOUT_DENSITY[density];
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
    };
}
/** Infer density key from current theme spacing (best-effort). */
function inferLayoutDensity(theme) {
    const y = theme.spacing?.itemPaddingY;
    if (y === exports.LAYOUT_DENSITY.compact.itemPaddingY)
        return 'compact';
    if (y === exports.LAYOUT_DENSITY.comfortable.itemPaddingY)
        return 'comfortable';
    return 'custom';
}
