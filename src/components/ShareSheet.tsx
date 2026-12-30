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
import { Icon, ICONS, Switch, Tabs } from './controls'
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

interface ShareSheetProps {
  moment: Date
  /** Local-only Birthday Postcard mode: adds birthday eyebrow and never puts the birth date in a shareable URL. */
  birthday?: boolean
  onClose: () => void
}

export function ShareSheet({ moment, birthday = false, onClose }: ShareSheetProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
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
  }, [moment, options, previewWidth, previewHeight])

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
        await navigator.share({ title, files: [file] })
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
      setStatus('Could not open the share sheet.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <Sheet title={birthday ? 'Birthday Postcard' : 'Share My Moon'} wide onClose={onClose}>
      <div className="flex flex-col gap-5">
        <div className="flex min-h-56 items-center justify-center rounded-xl bg-background/70 p-3">
          <canvas
            ref={canvas}
            width={previewWidth}
            height={previewHeight}
            role="img"
            aria-label={`Lunar postcard for ${describeDay(getDayPhase(date))}`}
            className={`max-h-[42svh] max-w-full rounded-lg border border-border/70 object-contain ${
              card === 'failed' ? 'hidden' : ''
            }`}
          />
          {card === 'failed' && (
            <p className="px-4 text-center text-sm text-primary">
              The postcard could not be rendered. Close this panel and try again. You can still copy the link.
            </p>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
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
                    className={`h-8 rounded-lg px-2.5 text-xs font-medium tabular-nums transition-colors ${
                      active
                        ? 'bg-elevated text-highlight ring-1 ring-accent'
                        : 'text-secondary hover:bg-elevated/60 hover:text-highlight'
                    }`}
                  >
                    {aspect}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-border/60 pt-3">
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

        <div className="space-y-2.5 border-t border-border/60 pt-4">
          <div className="flex flex-col gap-2">
            <button
              type="button"
              disabled={card !== 'ready' || exporting}
              onClick={() => void download()}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-full bg-highlight px-4 text-sm font-medium text-background transition-colors hover:bg-primary disabled:cursor-default disabled:opacity-40"
            >
              {exporting ? 'Preparing PNG…' : 'Download PNG'}
            </button>
            {(!birthday || CAN_NATIVE_SHARE) && (
              <div className={`grid gap-2 ${!birthday && CAN_NATIVE_SHARE ? 'grid-cols-2' : 'grid-cols-1'}`}>
                {!birthday && (
                  <button
                    type="button"
                    onClick={() => void copyLink()}
                    className="flex h-10 items-center justify-center rounded-full border border-border bg-elevated/50 px-4 text-sm font-medium text-highlight transition-colors hover:bg-elevated"
                  >
                    {copied ? 'Copied' : 'Copy link'}
                  </button>
                )}
                {CAN_NATIVE_SHARE && (
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={() => void nativeShare()}
                    className="flex h-10 items-center justify-center gap-1.5 rounded-full border border-border bg-elevated/50 px-4 text-sm font-medium text-highlight transition-colors hover:bg-elevated disabled:cursor-default disabled:opacity-40"
                  >
                    <Icon path={ICONS.share} />
                    <span>Share</span>
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 text-xs text-secondary">
            <span>
              {birthday
                ? 'Created locally in your browser. Your birth date is never saved or sent anywhere.'
                : 'Created locally. Links contain only the date and time.'}
            </span>
            <span className="shrink-0 tabular-nums">
              {dimensions.width} × {dimensions.height}
            </span>
          </div>

          <p role="status" aria-live="polite" className="min-h-4 text-xs text-primary">
            {status}
          </p>
        </div>
      </div>
    </Sheet>
  )
}
