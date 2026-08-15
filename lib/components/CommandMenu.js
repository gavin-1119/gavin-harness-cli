import { jsxs as _jsxs, jsx as _jsx } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { THEME } from '../brand.js';
function sourceLabel(source) {
    if (source === 'harness')
        return '内置';
    if (source === 'terminal')
        return '终端';
    return '技能';
}
export function CommandMenu({ commands, selected }) {
    const start = Math.min(Math.max(0, selected - 7), Math.max(0, commands.length - 8));
    return (_jsxs(Box, { flexDirection: "column", paddingLeft: 2, children: [commands.slice(start, start + 8).map((command, index) => (_jsxs(Text, { wrap: "truncate-end", ...index + start === selected ? { color: THEME.accent } : { color: THEME.text }, children: [index + start === selected ? '›' : ' ', " /", command.name, command.hint === undefined ? '' : ` ${command.hint}`, _jsxs(Text, { color: THEME.muted, children: ["  ", command.description, "  \u00B7 ", sourceLabel(command.source)] })] }, `${command.source}:${command.name}`))), commands.length === 0 ? _jsx(Text, { color: THEME.muted, children: "  \u6CA1\u6709\u5339\u914D\u7684\u547D\u4EE4" }) : null] }));
}
//# sourceMappingURL=CommandMenu.js.map