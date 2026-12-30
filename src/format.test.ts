import { expect, it } from 'vitest'
import { toBuddhistYear } from './format'

it('counts Buddhist years from 1 April until the 1941 reform', () => {
  expect(toBuddhistYear({ year: 2026, month: 1 })).toBe(2569)
  expect(toBuddhistYear({ year: 1941, month: 1 })).toBe(2484)
  // 24 June 1932 is known in Thailand as 2475, and 1 January 1940 still belonged to 2482.
  expect(toBuddhistYear({ year: 1932, month: 6 })).toBe(2475)
  expect(toBuddhistYear({ year: 1940, month: 1 })).toBe(2482)
})
