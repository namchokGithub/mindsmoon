import type { ContactKind } from '../astronomy/eclipse'

/** The codes that astronomers give to the contacts, and what happens at each. */
export const CONTACTS: Record<ContactKind, { readonly code: string; readonly name: string }> = {
  'penumbral-begins': { code: 'P1', name: 'Enters the penumbra' },
  'partial-begins': { code: 'U1', name: 'Partial begins' },
  'total-begins': { code: 'U2', name: 'Total begins' },
  greatest: { code: 'Max', name: 'Greatest eclipse' },
  'total-ends': { code: 'U3', name: 'Total ends' },
  'partial-ends': { code: 'U4', name: 'Partial ends' },
  'penumbral-ends': { code: 'P4', name: 'Leaves the penumbra' },
}
