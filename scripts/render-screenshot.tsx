import { mkdir, writeFile } from 'node:fs/promises'
import React from 'react'
import { render } from 'ink-testing-library'
import { Box, Text } from 'ink'
import stringWidth from 'string-width'
import { THEME } from '../src/brand.js'
import { CommandMenu } from '../src/components/CommandMenu.js'
import { Header } from '../src/components/Header.js'
import { StatusLine } from '../src/components/StatusLine.js'
import type { TuiControllerSnapshot } from '../src/controller.js'

const commands = [
  ['help', '查看全部终端命令'], ['models', '查看可用模型'],
  ['model', '切换当前会话模型'], ['sessions', '查找历史会话'],
  ['presets', '管理 Agent 预设'], ['settings', '查看或修改设置'],
  ['plugins', '查看已加载插件'], ['jobs', '查看后台任务'],
  ['export', '导出当前会话'], ['trajectory', '查看执行轨迹'],
].map(([name, description]) => ({ name: name as string, description: description as string, source: 'terminal' as const }))

const snapshot: TuiControllerSnapshot = {
  phase: 'idle', cwd: '/workspace/example-project', commands, transcript: [], panel: null,
  provider: 'deepseek-official', model: 'deepseek-v4-pro',
  permission: 'workspace-write',
}
function ScreenshotApp(): React.JSX.Element {
  return (
    <Box flexDirection="column">
      <Header
        snapshot={snapshot}
        columns={100}
        bannerFacts={{ version: '0.3.0' }}
      />
      <Box borderStyle="single" borderLeft={false} borderRight={false} paddingX={1}>
        <Text color={THEME.accent}>› /</Text>
      </Box>
      <CommandMenu commands={commands} selected={0} />
      <StatusLine snapshot={snapshot} columns={104} />
    </Box>
  )
}

const view = render(<ScreenshotApp />)
const frame = view.lastFrame() ?? ''
view.unmount()

const escape = (text: string): string => text
  .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const lines = frame.split('\n')
const width = 1320
const lineHeight = 22
const cellWidth = 9.64
const height = 76 + lines.length * lineHeight + 34
const headerRightColor = (value: string): string => {
  if (value.includes('本次更新')) return THEME.accent
  if (value.includes('Gavin Code v') || value.includes('/workspace/') || value.includes('输入任务开始')) return THEME.muted
  return THEME.text
}
const body = lines.map((value, index) => {
  const middleRail = value.indexOf('│', 1)
  const lastRail = value.lastIndexOf('│')
  if (value.startsWith('│') && middleRail > 0 && lastRail > middleRail) {
    const left = value.slice(0, middleRail + 1)
    const right = value.slice(middleRail + 1, lastRail)
    const rightX = 42 + stringWidth(left) * cellWidth
    const lastX = width - 10
    const y = 70 + index * lineHeight
    return `<text x="42" y="${y}" fill="${THEME.accent}">${escape(left)}</text>`
      + `<text x="${rightX}" y="${y}" fill="${headerRightColor(value)}">${escape(right)}</text>`
      + `<text x="${lastX}" y="${y}" fill="${THEME.accent}">${escape(value.slice(lastRail))}</text>`
  }
  const color = value.startsWith('╭') || value.startsWith('╰') || value.includes('›') || value.includes('◆ 就绪')
    ? THEME.accent
    : /^─+$/.test(value) || value.includes('· 终端') || value.includes('/workspace/')
      ? THEME.muted
      : THEME.text
  return `<text x="42" y="${70 + index * lineHeight}" fill="${color}">${escape(value)}</text>`
}).join('\n')
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" rx="22" fill="${THEME.background}"/>
<rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="21.5" fill="none" stroke="#17221A"/>
<circle cx="28" cy="26" r="7" fill="#ff5f57"/><circle cx="51" cy="26" r="7" fill="#febc2e"/><circle cx="74" cy="26" r="7" fill="#28c840"/>
<text x="${width / 2}" y="31" text-anchor="middle" fill="${THEME.muted}" font-family="SFMono-Regular, Menlo, monospace" font-size="14">gavin-code</text>
<g font-family="SFMono-Regular, Menlo, Consolas, monospace" font-size="16" xml:space="preserve">${body}</g>
</svg>\n`
const output = new URL('../docs/assets/', import.meta.url)
await mkdir(output, { recursive: true })
await writeFile(new URL('terminal.svg', output), svg)
process.stdout.write(`Rendered ${lines.length} terminal rows.\n`)
