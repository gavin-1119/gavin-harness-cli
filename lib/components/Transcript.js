import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { THEME } from '../brand.js';
function TranscriptRow({ node }) {
    if (node.kind === 'user')
        return _jsxs(Text, { children: [_jsx(Text, { bold: true, color: THEME.accent, children: "\u203A " }), node.text] });
    if (node.kind === 'assistant')
        return _jsx(Text, { color: THEME.text, children: node.text });
    if (node.kind === 'notice')
        return _jsx(Text, { color: THEME.muted, children: node.text });
    if (node.kind === 'error')
        return _jsxs(Text, { color: THEME.danger, children: ["\u00D7 ", node.text] });
    if (node.kind === 'deliverables')
        return _jsx(Text, { color: THEME.success, children: node.paths.join('  ') });
    if (node.kind === 'todos') {
        return (_jsx(Box, { flexDirection: "column", children: node.items.map((item, index) => {
                const marker = item.status === 'pending' ? '○' : item.status === 'in_progress' ? '◉' : '✓';
                const color = item.status === 'in_progress' ? THEME.accent : THEME.success;
                return (_jsxs(Text, { ...item.status === 'pending' ? {} : { color }, dimColor: item.status === 'completed', children: [marker, " ", item.content] }, `${index}-${item.content}`));
            }) }));
    }
    const marker = node.status === 'running' ? '◉' : node.status === 'success' ? '✓' : '×';
    const color = node.status === 'error' ? THEME.danger : node.status === 'success' ? THEME.success : THEME.accent;
    return _jsxs(Text, { children: [_jsxs(Text, { color: color, children: [marker, " ", node.title] }), node.detail === '' ? '' : `  ${node.detail}`] });
}
export function Transcript({ nodes }) {
    return (_jsx(Box, { flexDirection: "column", children: nodes.map(node => _jsx(TranscriptRow, { node: node }, node.id)) }));
}
//# sourceMappingURL=Transcript.js.map