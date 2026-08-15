import React from 'react'
import { Box, Text } from 'ink'
import type { BannerFacts } from '../banner-facts.js'
import {
  PRODUCT_MARK, PRODUCT_NAME, PRODUCT_UPDATE_NOTES, PRODUCT_WELCOME, THEME,
} from '../brand.js'
import type { TuiControllerSnapshot } from '../controller.js'
import { WELCOME_BOX_MIN } from '../layout.js'
import { HorizontalRule, WelcomeBox } from './WelcomeBox.js'
import { BrandMark } from './BrandMark.js'
import { PixelMascot } from './PixelMascot.js'

function WelcomeContent({ version, model, cwd }: {
  readonly version: string | undefined
  readonly model: string
  readonly cwd: string
}): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Text bold color={THEME.text} wrap="truncate-end">{PRODUCT_WELCOME}</Text>
      <Text color={THEME.muted} wrap="truncate-end">
        <Text color={THEME.accent}>{version === undefined ? PRODUCT_NAME : `${PRODUCT_NAME} v${version}`}</Text>  ·  {model}
      </Text>
      <Text color={THEME.muted} wrap="truncate-start">{cwd}</Text>
      <HorizontalRule />
      <Text color={THEME.accent}>本次更新</Text>
      {PRODUCT_UPDATE_NOTES.map(note => <Text key={note} wrap="truncate-end">• {note}</Text>)}
      <Text color={THEME.muted}>输入任务开始  <Text color={THEME.accent}>/</Text> 打开命令</Text>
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

  const title = `${PRODUCT_MARK} ${PRODUCT_NAME}`
  return (
    <Box marginBottom={1}>
      <WelcomeBox
        title={title}
        width={columns - 2}
        left={<PixelMascot />}
        right={<WelcomeContent version={bannerFacts?.version} model={model} cwd={snapshot.cwd} />}
      />
    </Box>
  )
}
