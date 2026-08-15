import React from 'react'
import { render } from 'ink-testing-library'
import stringWidth from 'string-width'
import { describe, expect, it } from 'vitest'
import { App } from '../src/app.tsx'
import type { BannerFacts } from '../src/banner-facts.ts'
import { PRODUCT_MARK } from '../src/brand.ts'
import type { TuiControllerSnapshot } from '../src/controller.ts'

function snapshot(overrides: Partial<TuiControllerSnapshot> = {}): TuiControllerSnapshot {
  return {
    phase: 'idle',
    cwd: '/workspace/example-project',
    commands: [],
    transcript: [],
    panel: null,
    sessionId: 'example-session',
    provider: 'deepseek-official',
    model: 'deepseek-v4-pro',
    permission: 'workspace-write',
    ...overrides,
  }
}

describe('terminal shell', () => {
  const bannerFacts: BannerFacts = {
    version: '0.1.5',
    latest: { version: '0.1.0', bullets: ['新增可换肤品牌层', '保留全部 dsh 命令映射'] },
  }

  it('renders the bordered welcome box and primary status', () => {
    expect(PRODUCT_MARK).toBe('◆')
    const view = render(<App snapshot={snapshot()} dispatch={() => {}} columns={100} bannerFacts={bannerFacts} />)
    const frame = view.lastFrame() ?? ''
    expect(frame).toContain('╭─ ◆ Gavin Code ')
    expect(frame).toContain('◆')
    expect(frame).toContain('▄████▄')
    expect(frame).toContain('欢迎回来，今天想一起做点什么？')
    expect(frame).toContain('Gavin Code v0.1.5')
    expect(frame).toContain('输入任务开始')
    expect(frame).toContain('本次更新')
    expect(frame).toContain('新增原创像素 IP 欢迎页')
    expect(frame).toContain('deepseek-v4-pro')
    expect(frame).toContain('工作区可写')
    expect(frame).toContain('example-project')
    expect(frame).not.toMatch(/\/Users\/|session-[0-9a-f-]{16,}/)
  })

  it('drops secondary status before primary state at narrow widths', () => {
    const view = render(<App snapshot={snapshot()} dispatch={() => {}} columns={64} bannerFacts={bannerFacts} />)
    const frame = view.lastFrame() ?? ''
    expect(frame).toContain('工作区可写')
    expect(frame).not.toContain('example-session')
    expect(frame).toContain('◆ Gavin Code')
    expect(frame).not.toContain('╭─')
    expect(frame).not.toContain('/workspace/example-project')
  })

  it.each([72, 99, 100])('uses the branded welcome box at %i columns', columns => {
    const frame = render(<App snapshot={snapshot()} dispatch={() => {}} columns={columns} />).lastFrame() ?? ''
    expect(frame).toContain('╭─ ◆ Gavin Code ')
    expect(frame).toContain('◆')
    expect(frame).toContain('▄████▄')
    expect(frame).toContain('本次更新')
    const lines = frame.split('\n')
    const bottomRail = lines.findIndex(line => line.startsWith('╰'))
    expect(Math.max(...lines.slice(0, bottomRail + 1).map(line => stringWidth(line)))).toBeLessThanOrEqual(columns)
  })
})
