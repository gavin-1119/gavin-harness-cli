import { jsxs as _jsxs } from "react/jsx-runtime";
import React from 'react';
import { Box, Text } from 'ink';
import { THEME } from '../brand.js';
import { STATUS_MODEL_MIN, STATUS_SESSION_MIN } from '../layout.js';
function phaseLabel(phase) {
    if (phase === 'running')
        return '执行中';
    if (phase === 'starting')
        return '启动中';
    if (phase === 'stopping')
        return '停止中';
    return '就绪';
}
function permissionLabel(permission) {
    if (permission === 'read-only')
        return '只读';
    if (permission === 'workspace-write')
        return '工作区可写';
    if (permission === 'full-access')
        return '完全访问';
    if (permission === 'approval')
        return '需确认';
    return permission;
}
export function StatusLine({ snapshot, columns }) {
    const permission = snapshot.permission ?? 'approval';
    const active = snapshot.phase === 'running' || snapshot.phase === 'starting' || snapshot.phase === 'stopping';
    return (_jsxs(Box, { borderStyle: "single", borderLeft: false, borderRight: false, borderBottom: false, children: [_jsxs(Text, { bold: active, color: THEME.accent, children: [active ? '●' : '◆', " ", phaseLabel(snapshot.phase)] }), _jsxs(Text, { color: THEME.muted, children: [" \u00B7 ", permissionLabel(permission)] }), columns >= STATUS_MODEL_MIN && snapshot.model !== undefined ? _jsxs(Text, { children: [" \u00B7 ", snapshot.model] }) : null, columns >= STATUS_SESSION_MIN && snapshot.sessionId !== undefined ? _jsxs(Text, { dimColor: true, children: [" \u00B7 ", snapshot.sessionId] }) : null] }));
}
//# sourceMappingURL=StatusLine.js.map