import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import stringWidth from 'string-width';
import { THEME } from '../brand.js';
function truncateToWidth(value, width) {
    let result = '';
    for (const character of value) {
        if (stringWidth(result + character) > width)
            break;
        result += character;
    }
    return result;
}
export function HorizontalRule() {
    return (_jsx(Box, { borderStyle: "single", borderTop: true, borderBottom: false, borderLeft: false, borderRight: false }));
}
export function buildWelcomeRail(title, width) {
    const fixedRailWidth = stringWidth('╭─  ╮');
    const visibleTitle = truncateToWidth(title, Math.max(0, width - fixedRailWidth));
    const fill = Math.max(0, width - stringWidth(`╭─ ${visibleTitle} ╮`));
    return `╭─ ${visibleTitle} ${'─'.repeat(fill)}╮`;
}
export function WelcomeBox({ title, width, left, right }) {
    const rail = buildWelcomeRail(title, width);
    return (_jsxs(Box, { flexDirection: "column", children: [_jsx(Text, { color: THEME.accent, children: rail }), _jsxs(Box, { width: width, borderStyle: "round", borderTop: false, borderColor: THEME.accent, paddingX: 1, children: [_jsx(Box, { flexDirection: "column", flexGrow: 1, children: left }), _jsx(Box, { flexDirection: "column", alignItems: "flex-end", flexShrink: 0, children: right })] })] }));
}
//# sourceMappingURL=WelcomeBox.js.map