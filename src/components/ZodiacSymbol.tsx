import type { SignName } from '../astronomy/zodiac'

/** Strokes in a 20 by 20 box around the origin. */
const SYMBOLS: Record<SignName, string> = {
  Aries: 'M0 9V-2C0-7-2-9-4.8-9S-8.5-7-8.5-5-7-2-5-2.5M0-2C0-7 2-9 4.8-9S8.5-7 8.5-5 7-2 5-2.5',
  Taurus: 'M0-2A5.5 5.5 0 1 1 0 9 5.5 5.5 0 1 1 0-2ZM-7.5-9C-6-4.5-3.5-2 0-2S6-4.5 7.5-9',
  Gemini: 'M-7.5-9C-3-7 3-7 7.5-9M-7.5 9C-3 7 3 7 7.5 9M-3.3-7.6V7.6M3.3-7.6V7.6',
  Cancer:
    'M-8.5-2.5A2.7 2.7 0 1 1-3.1-2.5 2.7 2.7 0 1 1-8.5-2.5C-8-7.5 2.5-9 8.5-5.5M8.5 2.5A2.7 2.7 0 1 1 3.1 2.5 2.7 2.7 0 1 1 8.5 2.5C8 7.5-2.5 9-8.5 5.5',
  Leo: 'M-2.5 3A2.9 2.9 0 1 1-8.3 3 2.9 2.9 0 1 1-2.5 3C-2.5 0-5.5-2-5.5-5S-2.5-9.5.5-9.5 6-7.5 6-4.5 2 2 2 6C2 8.5 3.5 9.5 5 9.5S7.5 8.5 8 7',
  Virgo:
    'M-9.5-8C-7.8-8-7-7-7-5V6M-7-5C-7-7-6-8-4.8-8S-2.7-7-2.7-5V6M-2.7-5C-2.7-7-1.7-8-.5-8S1.6-7 1.6-5V4.5C1.6 7.5 4 9.5 7.5 9.5M1.6-1.5C2.5-3.5 7.5-4.5 7.5-.5 7.5 3.5 3.5 6.5-1 9.5',
  Libra: 'M-8.5 8.5H8.5M-8.5 4H-3.3C-5-.5-8.5-9 0-9S5-.5 3.3 4H8.5',
  Scorpio:
    'M-9.5-8C-7.8-8-7-7-7-5V6M-7-5C-7-7-6-8-4.8-8S-2.7-7-2.7-5V6M-2.7-5C-2.7-7-1.7-8-.5-8S1.6-7 1.6-5V5C1.6 8 3 9 4.8 9S8.5 7.5 8.5 4M5.8 6 8.5 3.5 10.5 6.5',
  Sagittarius: 'M-8 8 8-8M0-8H8V0M-6.5-1 1 6.5',
  Capricorn: 'M-9-8C-7-8-6-7-6-4.5V3.5M-6-4.5C-6-7-4.5-8-3-8S0-7 0-4.5V4.5C0 7.5-1.5 9.5-4 9.5M0 3.5C0 1 1.7-.5 4-.5S8 1.3 8 3.5 6.3 7.5 4 7.5 0 6 0 3.5',
  Aquarius: 'M-9-1.5-5.5-5.5-2.5-1.5 1-5.5 4-1.5 8.5-5.5M-9 5.5-5.5 1.5-2.5 5.5 1 1.5 4 5.5 8.5 1.5',
  Pisces: 'M-7.5-9C-2.5-4-2.5 4-7.5 9M7.5-9C2.5-4 2.5 4 7.5 9M-7.5 0H7.5',
}

/** The sign of a sign, as part of a larger SVG, drawn around the origin in the color of its text. */
export function ZodiacSymbol({ sign, transform }: { sign: SignName; transform?: string }) {
  return (
    <path
      d={SYMBOLS[sign]}
      transform={transform}
      className="fill-none stroke-current"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  )
}
