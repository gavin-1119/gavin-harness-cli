import React from 'react'
import { Box, Text } from 'ink'
import { THEME } from '../brand.js'
import type { TranscriptNode } from '../controller-types.js'

function TranscriptRow({ node }: { readonly node: TranscriptNode }): React.JSX.Element {
  if (node.kind === 'user') return <Text><Text bold color={THEME.accent}>› </Text>{node.text}</Text>
  if (node.kind === 'assistant') return <Text color={THEME.text}>{node.text}</Text>
  if (node.kind === 'notice') return <Text color={THEME.muted}>{node.text}</Text>
  if (node.kind === 'error') return <Text color={THEME.danger}>× {node.text}</Text>
  if (node.kind === 'deliverables') return <Text color={THEME.success}>{node.paths.join('  ')}</Text>
  if (node.kind === 'todos') {
    return (
      <Box flexDirection="column">
        {node.items.map((item, index) => {
          const marker = item.status === 'pending' ? '○' : item.status === 'in_progress' ? '◉' : '✓'
          const color = item.status === 'in_progress' ? THEME.accent : THEME.success
          return (
            <Text
              key={`${index}-${item.content}`}
              {...item.status === 'pending' ? {} : { color }}
              dimColor={item.status === 'completed'}
            >
              {marker} {item.content}
            </Text>
          )
        })}
      </Box>
    )
  }
  const marker = node.status === 'running' ? '◉' : node.status === 'success' ? '✓' : '×'
  const color = node.status === 'error' ? THEME.danger : node.status === 'success' ? THEME.success : THEME.accent
  return <Text><Text color={color}>{marker} {node.title}</Text>{node.detail === '' ? '' : `  ${node.detail}`}</Text>
}

export function Transcript({ nodes }: { readonly nodes: readonly TranscriptNode[] }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      {nodes.map(node => <TranscriptRow key={node.id} node={node} />)}
    </Box>
  )
}
