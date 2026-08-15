import { jsx as _jsx } from "react/jsx-runtime";
import React from 'react';
import { Text } from 'ink';
import { productMark, THEME } from '../brand.js';
export function BrandMark() {
    return _jsx(Text, { bold: true, color: THEME.accent, children: productMark() });
}
//# sourceMappingURL=BrandMark.js.map