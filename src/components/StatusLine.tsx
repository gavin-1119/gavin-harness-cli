import React from 'react'
import { Box, Text } from 'ink'
import { THEME } from '../brand.js'
import type { TuiControllerSnapshot } from '../controller.js'
import { STATUS_MODEL_MIN, STATUS_SESSION_MIN } from '../layout.js'

function phaseLabel(phase: TuiControllerSnapshot['phase']): string {
  if (phase === 'running') return '执行中'
  if (phase === 'starting') return '启动中'
  if (phase === 'stopping') return '停止中'
  return '就绪'
}

function permissionLabel(permission: string): string {
  if (permission === 'read-only') return '只读'
  if (permission === 'workspace-write') return '工作区可写'
  if (permission === 'full-access') return '完全访问'
  if (permission === 'approval') return '需确认'
  return permission
}

export function StatusLine({ snapshot, columns }: {
  readonly snapshot: TuiControllerSnapshot
  readonly columns: number
}): React.JSX.Element {
  const permission = snapshot.permission ?? 'approval'
  const active = snapshot.phase === 'running' || snapshot.phase === 'starting' || snapshot.phase === 'stopping'
  return (
    <Box borderStyle="single" borderLeft={false} borderRight={false} borderBottom={false}>
      <Text bold={active} color={THEME.accent}>{active ? '●' : '◆'} {phaseLabel(snapshot.phase)}</Text>
      <Text color={THEME.muted}> · {permissionLabel(permission)}</Text>
      {columns >= STATUS_MODEL_MIN && snapshot.model !== undefined ? <Text> · {snapshot.model}</Text> : null}
      {columns >= STATUS_SESSION_MIN && snapshot.sessionId !== undefined ? <Text dimColor> · {snapshot.sessionId}</Text> : null}
    </Box>
  )
}
