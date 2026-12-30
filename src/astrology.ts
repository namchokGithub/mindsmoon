import type { SignName } from './astronomy/zodiac'

/**
 * Meanings that Western astrology gives to the Moon in each sign. These are beliefs, not findings,
 * and the interface must always say so. Nothing here enters a calculation.
 */
export interface SignTradition {
  readonly element: 'Fire' | 'Earth' | 'Air' | 'Water'
  readonly quality: 'Cardinal' | 'Fixed' | 'Mutable'
  /** What astrologers associate with the Moon in this sign. */
  readonly moon: string
}

export const SIGN_TRADITIONS: Record<SignName, SignTradition> = {
  Aries: { element: 'Fire', quality: 'Cardinal', moon: 'quick feelings, courage and a wish to begin things' },
  Taurus: { element: 'Earth', quality: 'Fixed', moon: 'calm, comfort and loyalty to what is familiar' },
  Gemini: { element: 'Air', quality: 'Mutable', moon: 'curiosity, talk and changing moods' },
  Cancer: { element: 'Water', quality: 'Cardinal', moon: 'home, care and long memory. Astrologers call it the Moon’s own sign' },
  Leo: { element: 'Fire', quality: 'Fixed', moon: 'warmth, pride and a love of being seen' },
  Virgo: { element: 'Earth', quality: 'Mutable', moon: 'order, usefulness and attention to detail' },
  Libra: { element: 'Air', quality: 'Cardinal', moon: 'harmony, company and fairness' },
  Scorpio: { element: 'Water', quality: 'Fixed', moon: 'intensity, privacy and deep attachment' },
  Sagittarius: { element: 'Fire', quality: 'Mutable', moon: 'optimism, freedom and a taste for travel' },
  Capricorn: { element: 'Earth', quality: 'Cardinal', moon: 'reserve, duty and patience' },
  Aquarius: { element: 'Air', quality: 'Fixed', moon: 'independence, friendship and unusual ideas' },
  Pisces: { element: 'Water', quality: 'Mutable', moon: 'imagination, sympathy and dreams' },
}
