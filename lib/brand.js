/**
 * Gavin Code product identity and terminal theme.
 *
 * The palette is designed for dark terminals. Keep product copy and colors
 * here so UI changes do not leak into the Harness service/controller layer.
 */
export const PRODUCT_NAME = 'Gavin Code';
export const PRODUCT_SHORT_NAME = 'Gavin';
export const PRODUCT_TAGLINE = '专注编码，保持清晰';
export const PRODUCT_MARK = '◆';
export const PRODUCT_MARK_ASCII = '>';
export const THEME = {
    background: '#050806',
    surface: '#0B110D',
    accent: '#39FF88',
    accentSoft: '#9AFFBE',
    text: '#E8F2EB',
    muted: '#7D8C82',
    success: '#39FF88',
    warning: '#FFD166',
    danger: '#FF5C7A',
};
export function productMark() {
    return process.env.GAVIN_HARNESS_ASCII === '1' ? PRODUCT_MARK_ASCII : PRODUCT_MARK;
}
//# sourceMappingURL=brand.js.map