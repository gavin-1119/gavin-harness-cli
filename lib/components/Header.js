import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { PRODUCT_NAME, PRODUCT_TAGLINE, THEME } from '../brand.js';
import { WELCOME_BOX_MIN } from '../layout.js';
import { WelcomeBox, HorizontalRule } from './WelcomeBox.js';
import { BrandMark } from './BrandMark.js';
function LeftColumn({ model, cwd }) {
    return (_jsxs(Box, { flexDirection: "column", alignItems: "center", justifyContent: "center", flexGrow: 1, children: [_jsxs(Box, { children: [_jsx(BrandMark, {}), _jsxs(Text, { bold: true, color: THEME.accent, children: [" ", PRODUCT_NAME] })] }), _jsx(Text, { dimColor: true, children: PRODUCT_TAGLINE }), _jsx(Text, { dimColor: true, wrap: "truncate-end", children: model }), _jsx(Text, { dimColor: true, wrap: "truncate-start", children: cwd })] }));
}
function RightColumn({ bannerFacts }) {
    return (_jsxs(Box, { flexDirection: "column", children: [_jsx(Text, { color: THEME.accent, children: "\u5FEB\u901F\u5F00\u59CB" }), _jsx(Text, { wrap: "truncate-end", children: "\u8F93\u5165 / \u6253\u5F00\u547D\u4EE4\u83DC\u5355\uFF0CEnter \u53D1\u9001" }), _jsx(Text, { wrap: "truncate-end", children: "\u8F93\u5165 /help \u67E5\u770B\u5168\u90E8\u547D\u4EE4" }), bannerFacts?.latest === undefined ? null : (_jsxs(_Fragment, { children: [_jsx(HorizontalRule, {}), _jsxs(Text, { color: THEME.accent, wrap: "truncate-end", children: ["\u672C\u6B21\u66F4\u65B0 v", bannerFacts.latest.version] }), bannerFacts.latest.bullets.map(bullet => (_jsxs(Text, { wrap: "truncate-end", children: ["\u2022 ", bullet] }, bullet)))] }))] }));
}
export function Header({ snapshot, columns, bannerFacts }) {
    const model = snapshot.model === undefined ? 'model loading…' : snapshot.model;
    if (columns < WELCOME_BOX_MIN) {
        return (_jsxs(Box, { flexDirection: "column", marginBottom: 1, children: [_jsxs(Box, { children: [_jsx(BrandMark, {}), _jsxs(Text, { bold: true, color: THEME.accent, children: [" ", PRODUCT_NAME] })] }), _jsx(Text, { children: model })] }));
    }
    const title = `${PRODUCT_NAME}${bannerFacts?.version === undefined ? '' : ` v${bannerFacts.version}`}`;
    return (_jsx(Box, { marginBottom: 1, children: _jsx(WelcomeBox, { title: title, width: columns - 2, left: _jsx(LeftColumn, { model: model, cwd: snapshot.cwd }), right: _jsx(RightColumn, { ...bannerFacts === undefined ? {} : { bannerFacts } }) }) }));
}
//# sourceMappingURL=Header.js.map