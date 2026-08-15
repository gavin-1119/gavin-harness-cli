import React from 'react'
import { Box, Text } from 'ink'
import stringWidth from 'string-width'
import { THEME } from '../brand.js'

function truncateToWidth(value: string, width: number): string {
  let result = ''
  for (const character of value) {
    if (stringWidth(result + character) > width) break
    result += character
  }
  return result
}

export function HorizontalRule(): React.JSX.Element {
  return (
    <Box
      borderStyle="single"
      borderTop
      borderBottom={false}
      borderLeft={false}
      borderRight={false}
    />
  )
}

export function buildWelcomeRail(title: string, width: number): string {
  const fixedRailWidth = stringWidth('╭─  ╮')
  const visibleTitle = truncateToWidth(title, Math.max(0, width - fixedRailWidth))
  const fill = Math.max(0, width - stringWidth(`╭─ ${visibleTitle} ╮`))
  return `╭─ ${visibleTitle} ${'─'.repeat(fill)}╮`
}

export function WelcomeBox({ title, width, left, right }: {
  readonly title: string
  readonly width: number
  readonly left: React.ReactNode
  readonly right: React.ReactNode
}): React.JSX.Element {
  const rail = buildWelcomeRail(title, width)

  return (
    <Box flexDirection="column">
      <Text color={THEME.accent}>{rail}</Text>
      <Box width={width} borderStyle="round" borderTop={false} borderColor={THEME.accent} paddingX={1}>
        <Box flexDirection="column" flexGrow={1}>{left}</Box>
        <Box flexDirection="column" alignItems="flex-end" flexShrink={0}>{right}</Box>
      </Box>
    </Box>
  )
}
