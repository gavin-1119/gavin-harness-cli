import React from 'react'
import { Text } from 'ink'
import { productMark, THEME } from '../brand.js'

export function BrandMark(): React.JSX.Element {
  return <Text bold color={THEME.accent}>{productMark()}</Text>
}
