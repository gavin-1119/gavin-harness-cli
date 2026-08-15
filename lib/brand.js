/**
 * Temporary product identity and terminal theme.
 *
 * Keep product copy and colors here so a future UI redesign does not need to
 * touch the Harness service/controller layer.
 */
export const PRODUCT_NAME = 'Gavin Harness';
export const PRODUCT_SHORT_NAME = 'Gavin';
export const PRODUCT_TAGLINE = 'Your local agent workspace';
export const PRODUCT_MARK = '◈';
export const PRODUCT_MARK_ASCII = '*';
export const THEME = {
    accent: '#8B7CFF',
    success: 'green',
    warning: 'yellow',
    danger: 'red',
};
export function productMark() {
    return process.env.GAVIN_HARNESS_ASCII === '1' ? PRODUCT_MARK_ASCII : PRODUCT_MARK;
}
//# sourceMappingURL=brand.js.map