import { useEffect, useRef, useState } from 'react'
import { toCalendarDate } from '../astronomy/calendar-date'
import { describeDay } from '../format'
import { getDayPhase } from '../astronomy/moon'
import { CARD, drawCard } from '../share-card'
import { formatShareLink, toIsoDate } from '../share-link'
import { TextButton } from './controls'
import { Sheet } from './Sheet'

export function ShareSheet({ moment, onClose }: { moment: Date; onClose: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [card, setCard] = useState<'drawing' | 'ready' | 'failed'>('drawing')
  const [status, setStatus] = useState('')
  const date = toCalendarDate(moment)
  const link = formatShareLink(moment, window.location.href)

  useEffect(() => {
    drawCard(canvas.current!, moment).then(
      () => setCard('ready'),
      () => setCard('failed'),
    )
  }, [moment])

  const download = () =>
    canvas.current!.toBlob((blob) => {
      if (!blob) {
        setStatus('The image could not be saved. Try again.')
        return
      }
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `mindsmoon-${toIsoDate(date)}.png`
      anchor.click()
      // Safari still reads the address after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus('Image downloaded.')
    }, 'image/png')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setStatus('Link copied.')
    } catch {
      setStatus('The browser blocked copying. Select the link below and copy it.')
    }
  }

  return (
    <Sheet title="Share My Moon" onClose={onClose}>
      <canvas
        ref={canvas}
        width={CARD.width}
        height={CARD.height}
        role="img"
        aria-label={`Picture of the Moon on ${describeDay(getDayPhase(date))}`}
        className={`mx-auto max-h-[55svh] max-w-full rounded-xl border border-border ${card === 'failed' ? 'hidden' : ''}`}
      />
      {card === 'failed' && (
        <p className="text-sm text-primary">The picture could not be drawn. Close this panel and open it again. The link still works.</p>
      )}
      <div className="mt-3 flex flex-wrap justify-center">
        {card === 'ready' && <TextButton onClick={download}>Download PNG</TextButton>}
        <TextButton onClick={() => void copy()}>Copy link</TextButton>
      </div>
      <p role="status" className="min-h-5 text-center text-sm text-primary">
        {status}
      </p>
      <p className="mt-2 text-center text-xs break-all text-secondary select-all">{link}</p>
      <p className="mt-3 text-xs text-secondary">
        The picture is made in your browser and nothing is uploaded. The link holds only the date and time.
      </p>
    </Sheet>
  )
}
