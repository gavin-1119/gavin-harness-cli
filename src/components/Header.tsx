import React from 'react'
import { Box, Text } from 'ink'
import type { BannerFacts } from '../banner-facts.js'
import { PRODUCT_MARK, PRODUCT_NAME, PRODUCT_TAGLINE, THEME } from '../brand.js'
import type { TuiControllerSnapshot } from '../controller.js'
import { WELCOME_BOX_MIN } from '../layout.js'
import { WelcomeBox } from './WelcomeBox.js'
import { BrandMark } from './BrandMark.js'

function PrimaryColumn(): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Text color={THEME.text}>{PRODUCT_TAGLINE}</Text>
      <Text color={THEME.muted}>输入任务开始  <Text color={THEME.accent}>/</Text> 打开命令</Text>
    </Box>
  )
}

function ContextColumn({ model, cwd }: { readonly model: string; readonly cwd: string }): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Text color={THEME.accent} wrap="truncate-start">{model}</Text>
      <Text color={THEME.muted} wrap="truncate-start">{cwd}</Text>
    </Box>
  )
}

export function Header({ snapshot, columns, bannerFacts }: {
  readonly snapshot: TuiControllerSnapshot
  readonly columns: number
  readonly bannerFacts?: BannerFacts
}): React.JSX.Element {
  const model = snapshot.model === undefined ? 'model loading…' : snapshot.model
  if (columns < WELCOME_BOX_MIN) {
    return (
      <Box flexDirection="column" marginBottom={1}>
        <Box><BrandMark /><Text bold color={THEME.accent}> {PRODUCT_NAME}</Text></Box>
        <Text color={THEME.muted}>{model}  ·  / 打开命令</Text>
      </Box>
    )
  }

  const title = `${PRODUCT_MARK} ${PRODUCT_NAME}${bannerFacts?.version === undefined ? '' : ` · v${bannerFacts.version}`}`
  return (
    <Box marginBottom={1}>
      <WelcomeBox
        title={title}
        width={columns - 2}
        left={<PrimaryColumn />}
        right={<ContextColumn model={model} cwd={snapshot.cwd} />}
      />
    </Box>
  )
}
