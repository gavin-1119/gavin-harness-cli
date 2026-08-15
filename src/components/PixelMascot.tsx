import React from 'react'
import { Box, Text } from 'ink'
import { THEME } from '../brand.js'

export const PIXEL_MASCOT = [
  '    ▄████▄    ',
  '  ▄██████▄  ',
  '  █ ▀    ▀ █  ',
  ' █    ▄▄    █ ',
  ' █   ▀▄▄▀   █ ',
  '  ▀█▄▄▄▄█▀  ',
  '   █ ▀▀ █   ',
  '   ▀    ▀   ',
] as const

export const PIXEL_MASCOT_ASCII = [
  '    .----.    ',
  '  ./      \\.  ',
  '  | o    o |  ',
  ' |    __    | ',
  ' |   /__\\   | ',
  '  \\________/  ',
  '   |  ||  |   ',
  '   `  ``  `   ',
] as const

export function mascotLines(ascii = process.env.GAVIN_HARNESS_ASCII === '1'): readonly string[] {
  return ascii ? PIXEL_MASCOT_ASCII : PIXEL_MASCOT
}

export function PixelMascot(): React.JSX.Element {
  return (
    <Box flexDirection="column" alignItems="center">
      {mascotLines().map((line, index) => (
        <Text key={index} bold color={index === 2 || index === 4 ? THEME.accentSoft : THEME.accent}>{line}</Text>
      ))}
    </Box>
  )
}
