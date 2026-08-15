import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildRepoMap } from '../src/repo-map.js'

describe('repository map', () => {
  it('extracts symbols and ranks files related to the query', async () => {
    const cwd = await mkdtemp(join(tmpdir(), 'gavin-map-'))
    await mkdir(join(cwd, 'src'))
    await writeFile(join(cwd, 'src', 'payments.ts'), 'export class PaymentService {}\nexport function chargeCard() {}\n')
    await writeFile(join(cwd, 'src', 'unrelated.ts'), 'export function helper() {}\n')
    const map = await buildRepoMap(cwd, 'payment charge', { maxChars: 2_000 })
    expect(map).toContain('src/payments.ts')
    expect(map).toContain('PaymentService')
    expect(map.indexOf('src/payments.ts')).toBeLessThan(map.indexOf('src/unrelated.ts'))
  })
})
