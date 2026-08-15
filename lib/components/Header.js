import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { PRODUCT_MARK, PRODUCT_NAME, PRODUCT_TAGLINE, THEME } from '../brand.js';
import { WELCOME_BOX_MIN } from '../layout.js';
import { WelcomeBox } from './WelcomeBox.js';
import { BrandMark } from './BrandMark.js';
function PrimaryColumn() {
    return (_jsxs(Box, { flexDirection: "column", children: [_jsx(Text, { color: THEME.text, children: PRODUCT_TAGLINE }), _jsxs(Text, { color: THEME.muted, children: ["\u8F93\u5165\u4EFB\u52A1\u5F00\u59CB  ", _jsx(Text, { color: THEME.accent, children: "/" }), " \u6253\u5F00\u547D\u4EE4"] })] }));
}
function ContextColumn({ model, cwd }) {
    return (_jsxs(Box, { flexDirection: "column", children: [_jsx(Text, { color: THEME.accent, wrap: "truncate-start", children: model }), _jsx(Text, { color: THEME.muted, wrap: "truncate-start", children: cwd })] }));
}
export function Header({ snapshot, columns, bannerFacts }) {
    const model = snapshot.model === undefined ? 'model loading…' : snapshot.model;
    if (columns < WELCOME_BOX_MIN) {
        return (_jsxs(Box, { flexDirection: "column", marginBottom: 1, children: [_jsxs(Box, { children: [_jsx(BrandMark, {}), _jsxs(Text, { bold: true, color: THEME.accent, children: [" ", PRODUCT_NAME] })] }), _jsxs(Text, { color: THEME.muted, children: [model, "  \u00B7  / \u6253\u5F00\u547D\u4EE4"] })] }));
    }
    const title = `${PRODUCT_MARK} ${PRODUCT_NAME}${bannerFacts?.version === undefined ? '' : ` · v${bannerFacts.version}`}`;
    return (_jsx(Box, { marginBottom: 1, children: _jsx(WelcomeBox, { title: title, width: columns - 2, left: _jsx(PrimaryColumn, {}), right: _jsx(ContextColumn, { model: model, cwd: snapshot.cwd }) }) }));
}
//# sourceMappingURL=Header.js.map