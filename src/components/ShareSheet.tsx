import { useEffect, useRef, useState } from 'react'
import { toCalendarDate } from '../astronomy/calendar-date'
import { getDayPhase } from '../astronomy/moon'
import { describeDay } from '../format'
import {
  CARD_DIMENSIONS,
  DEFAULT_CARD_OPTIONS,
  drawCard,
  renderCardPng,
  type CardAspect,
  type CardOptions,
  type CardTemplate,
} from '../share-card'
import { formatShareLink, toIsoDate } from '../share-link'
import { usePocket } from '../use-pocket'
import { Switch, Tabs } from './controls'
import { ShareIcon } from './icons'
import { Sheet } from './Sheet'

const TEMPLATES: readonly { value: CardTemplate; text: string }[] = [
  { value: 'minimal', text: 'Minimal' },
  { value: 'scientific', text: 'Scientific' },
  { value: 'cinematic', text: 'Cinematic' },
]

const ASPECTS: readonly CardAspect[] = ['1:1', '4:5', '9:16', '16:9']

/** Preview renders at half resolution for instant updates while export uses full CARD_DIMENSIONS. */
const PREVIEW_SCALE = 0.5

const CAN_NATIVE_SHARE = typeof navigator !== 'undefined' && typeof navigator.share === 'function'
const CAN_COPY_IMAGE = typeof ClipboardItem === 'function' && typeof navigator.clipboard?.write === 'function'

interface ShareSheetProps {
  moment: Date
  /** Local-only Birthday Postcard mode: adds birthday eyebrow and never puts the birth date in a shareable URL. */
  birthday?: boolean
  onClose: () => void
}

export function ShareSheet({ moment, birthday = false, onClose }: ShareSheetProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const pocket = usePocket()
  const [options, setOptions] = useState<CardOptions>(() =>
    birthday
      ? { ...DEFAULT_CARD_OPTIONS, template: 'cinematic', showTime: false, eyebrow: 'The Moon When You Were Born' }
      : DEFAULT_CARD_OPTIONS,
  )
  const [card, setCard] = useState<'drawing' | 'ready' | 'failed'>('drawing')
  const [exporting, setExporting] = useState(false)
  const [copied, setCopied] = useState(false)
  const [status, setStatus] = useState('')
  const copiedTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const date = toCalendarDate(moment)
  const link = formatShareLink(moment, window.location.href)
  const dimensions = CARD_DIMENSIONS[options.aspect]
  const previewWidth = Math.round(dimensions.width * PREVIEW_SCALE)
  const previewHeight = Math.round(dimensions.height * PREVIEW_SCALE)

  useEffect(() => {
    let cancelled = false
    const el = canvas.current
    if (!el) return
    el.width = previewWidth
    el.height = previewHeight
    drawCard(el, moment, options).then(
      () => {
        if (!cancelled) setCard('ready')
      },
      () => {
        if (!cancelled) setCard('failed')
      },
    )
    return () => {
      cancelled = true
    }
    // Turning the phone between the two layouts makes a new canvas.
  }, [moment, options, previewWidth, previewHeight, pocket === null])

  useEffect(() => {
    return () => {
      if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
    }
  }, [])

  const update = (patch: Partial<CardOptions>) => setOptions((prev) => ({ ...prev, ...patch }))

  const download = async () => {
    if (exporting) return
    setExporting(true)
    setStatus('')
    try {
      const blob = await renderCardPng(moment, options)
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = `mindsmoon-${toIsoDate(date)}-${options.template}.png`
      anchor.click()
      // Safari still reads the address after the click returns.
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setStatus(`Saved ${dimensions.width} × ${dimensions.height} PNG.`)
    } catch {
      setStatus('Could not save the PNG. Try again.')
    } finally {
      setExporting(false)
    }
  }

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setStatus('Link copied.')
      if (copiedTimer.current !== null) clearTimeout(copiedTimer.current)
      copiedTimer.current = setTimeout(() => setCopied(false), 2000)
    } catch {
      setStatus('Browser blocked clipboard access.')
    }
  }

  const copyImage = async () => {
    if (exporting) return
    setExporting(true)
    setStatus('')
    try {
      // Safari only allows the write during the click, so it gets the picture as a promise.
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': renderCardPng(moment, options) })])
      setStatus('Image copied.')
    } catch {
      setStatus('Could not copy the image. Use Download PNG instead.')
    } finally {
      setExporting(false)
    }
  }

  const nativeShare = async () => {
    if (!CAN_NATIVE_SHARE || exporting) return
    setExporting(true)
    setStatus('')
    const title = `MindsMoon · ${describeDay(getDayPhase(date))}`
    try {
      const blob = await renderCardPng(moment, options)
      const file = new File([blob], `mindsmoon-${toIsoDate(date)}-${options.template}.png`, {
        type: 'image/png',
      })
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        // Without a title: Chrome on macOS shares it as an item of its own, next to the picture.
        await navigator.share({ files: [file] })
      } else if (!birthday) {
        await navigator.share({ title, url: link })
      } else {
        setStatus('Use Download PNG to save your Birthday Postcard.')
        return
      }
      setStatus('Shared.')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      if (!birthday) {
        try {
          await navigator.share({ title, url: link })
          return
        } catch (fallbackError) {
          if (fallbackError instanceof DOMException && fallbackError.name === 'AbortError') return
        }
      }
      try {
        // The last way out, for a browser that refuses to share at all.
        if (birthday) throw error
        await navigator.clipboard.writeText(link)
        setStatus('Sharing did not work, so the link was copied.')
      } catch {
        setStatus('Could not open the share sheet.')
      }
    } finally {
      setExporting(false)
    }
  }

  const preview = (
    <div className="flex min-h-56 items-center justify-center rounded-xl bg-background/70 p-3 pocket:relative pocket:h-full pocket:min-h-0 pocket:p-0">
      <canvas
        ref={canvas}
        width={previewWidth}
        height={previewHeight}
        role="img"
        aria-label={`Lunar postcard for ${describeDay(getDayPhase(date))}`}
        className={`max-h-[42svh] max-w-full rounded-lg border border-border/70 object-contain pocket:absolute pocket:inset-0 pocket:m-auto pocket:max-h-full ${
          card === 'failed' ? 'hidden' : ''
        }`}
      />
      {card === 'failed' && (
        <p className="px-4 text-center text-sm text-primary">
          The postcard could not be rendered. Close this panel and try again. You can still copy the link.
        </p>
      )}
    </div>
  )

  const settings = (
    <div className="space-y-4 pocket:space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3 pocket:gap-y-1">
        <Tabs
          label="Template"
          value={options.template}
          options={TEMPLATES}
          onChange={(template) => update({ template })}
        />
        <div role="group" aria-label="Aspect ratio" className="flex items-center gap-1">
          {ASPECTS.map((aspect) => {
            const active = options.aspect === aspect
            return (
              <button
                key={aspect}
                type="button"
                aria-pressed={active}
                onClick={() => update({ aspect })}
                className={`h-8 rounded-lg px-2.5 text-xs font-medium transition-colors pocket:h-11 pocket:min-w-11 ${
                  active
                    ? 'bg-elevated text-highlight ring-1 ring-accent pocket:ring-inset'
                    : 'text-secondary hover:bg-elevated/60 hover:text-highlight'
                }`}
              >
                {aspect}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border/60 pt-3 pocket:gap-y-0 pocket:pt-1">
        <Switch checked={options.showInfo} onChange={(showInfo) => update({ showInfo })}>
          Lunar info
        </Switch>
        <Switch checked={options.showStars} onChange={(showStars) => update({ showStars })}>
          Stars
        </Switch>
        <Switch checked={options.showTime} onChange={(showTime) => update({ showTime })}>
          Time & zone
        </Switch>
      </div>
    </div>
  )

  const secondary =
    'flex h-10 items-center justify-center rounded-full border border-border bg-elevated/50 px-4 text-sm font-medium text-highlight transition-colors hover:bg-elevated disabled:cursor-default disabled:opacity-40 pocket:h-11 pocket:px-3 pocket:whitespace-nowrap'
  const actions = (
    <div className="flex flex-col gap-2 pocket:flex-row">
      <button
        type="button"
        disabled={card !== 'ready' || exporting}
        onClick={() => void download()}
        className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-highlight px-4 text-sm font-medium text-background transition-colors hover:bg-primary disabled:cursor-default disabled:opacity-40 pocket:h-11 pocket:w-auto pocket:flex-1 pocket:px-2"
      >
        {exporting ? (
          'Preparing PNG…'
        ) : (
          <span>
            Download<span className="pocket:max-[22.5rem]:hidden"> PNG</span>
          </span>
        )}
      </button>
      {(!birthday || CAN_COPY_IMAGE || CAN_NATIVE_SHARE) && (
        <div className="grid auto-cols-fr grid-flow-col gap-2 pocket:flex">
          {/* Phones have no room for a fourth button, and share straight into an app. */}
          {CAN_COPY_IMAGE && (
            <button
              type="button"
              disabled={card !== 'ready' || exporting}
              onClick={() => void copyImage()}
              className={`${secondary} pocket:hidden`}
            >
              Copy image
            </button>
          )}
          {!birthday && (
            <button type="button" onClick={() => void copyLink()} className={secondary}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
          )}
          {CAN_NATIVE_SHARE && (
            <button type="button" disabled={exporting} onClick={() => void nativeShare()} className={`${secondary} gap-1.5`}>
              <ShareIcon size={18} />
              <span>Share</span>
            </button>
          )}
        </div>
      )}
    </div>
  )

  const notes = (
    <div className="flex items-center justify-between gap-2 text-xs text-secondary">
      <span>
        {birthday
          ? 'Created locally in your browser. Your birth date is never saved or sent anywhere.'
          : 'Created locally. Links contain only the date and time.'}
      </span>
      <span className="shrink-0">
        {dimensions.width} × {dimensions.height}
      </span>
    </div>
  )
  const message = (
    <p role="status" aria-live="polite" className="min-h-4 text-xs text-primary pocket:mb-2 pocket:empty:mb-0 pocket:empty:min-h-0">
      {status}
    </p>
  )
  const title = birthday ? 'Birthday Postcard' : 'Share My Moon'

  if (pocket) {
    return (
      <Sheet
        title={title}
        full
        scroll={false}
        footer={
          <>
            {message}
            {actions}
          </>
        }
        onClose={onClose}
      >
        {/* The picture takes the room that is left, and the settings scroll where there is little of it. */}
        <div className="flex min-h-0 flex-1 gap-4 px-5 pb-2 portrait:flex-col">
          <div className="min-h-32 min-w-0 flex-1">{preview}</div>
          <div className="min-h-0 space-y-2 overflow-y-auto overscroll-contain landscape:flex-1">
            {settings}
            {notes}
          </div>
        </div>
      </Sheet>
    )
  }
  return (
    <Sheet title={title} wide onClose={onClose}>
      <div className="flex flex-col gap-5">
        {preview}
        {settings}
        <div className="space-y-2.5 border-t border-border/60 pt-4">
          {actions}
          {notes}
          {message}
        </div>
      </div>
    </Sheet>
  )
}
