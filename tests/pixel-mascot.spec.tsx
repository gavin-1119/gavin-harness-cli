import React from 'react'
import { render } from 'ink-testing-library'
import stringWidth from 'string-width'
import { describe, expect, it } from 'vitest'
import {
  mascotLines, PIXEL_MASCOT, PIXEL_MASCOT_ASCII, PixelMascot,
} from '../src/components/PixelMascot.tsx'

describe('Gavin Code pixel mascot', () => {
  it('renders a compact eight-row original character', () => {
    const frame = render(<PixelMascot />).lastFrame() ?? ''
    expect(frame).toContain('▄████▄')
    expect(frame.split('\n')).toHaveLength(8)
    expect(Math.max(...PIXEL_MASCOT.map(line => stringWidth(line)))).toBeLessThanOrEqual(18)
  })

  it('provides a portable ASCII fallback with matching height', () => {
    expect(mascotLines(true)).toBe(PIXEL_MASCOT_ASCII)
    expect(PIXEL_MASCOT_ASCII).toHaveLength(PIXEL_MASCOT.length)
    expect(PIXEL_MASCOT_ASCII.join('\n')).not.toContain('█')
  })
})
