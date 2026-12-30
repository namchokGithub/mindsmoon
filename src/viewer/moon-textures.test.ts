import { afterEach, expect, it, vi } from 'vitest'
import { deservesFinest, download, shareReceived } from './moon-textures'

afterEach(() => vi.unstubAllGlobals())

async function progressOf(headers: Record<string, string>) {
  const body = new ReadableStream({
    start(controller) {
      controller.enqueue(new Uint8Array(40))
      controller.enqueue(new Uint8Array(60))
      controller.close()
    },
  })
  vi.stubGlobal('fetch', async () => new Response(body, { headers }))
  const seen: [number, number | null][] = []
  const blob = await download('/moon', new AbortController().signal, (...bytes) => seen.push(bytes))
  expect(blob.size).toBe(100)
  return seen
}

it('counts the bytes that arrive, and gives a total only when the server does', async () => {
  expect(await progressOf({ 'Content-Length': '100' })).toEqual([[40, 100], [100, 100]])
  expect(await progressOf({})).toEqual([[40, null], [100, null]])
  // The length is that of the compressed answer.
  expect(await progressOf({ 'Content-Length': '30', 'Content-Encoding': 'br' })).toEqual([[40, null], [100, null]])
})

it('fails on an error page instead of using it as a picture', async () => {
  vi.stubGlobal('fetch', async () => new Response('Not found', { status: 404 }))
  await expect(download('/moon', new AbortController().signal, () => {})).rejects.toThrow('404')
})

it('gives no share until every size is known', () => {
  expect(shareReceived([{ received: 50, total: 100 }, { received: 0, total: null }])).toBeNull()
  expect(shareReceived([{ received: 50, total: 100 }, { received: 25, total: 200 }])).toBe(0.25)
})

it('leaves the finest pictures to fast connections and wide screens', () => {
  expect(deservesFinest(800, true, false)).toBe(true)
  expect(deservesFinest(8000, true, false)).toBe(false)
  expect(deservesFinest(800, false, false)).toBe(false)
  expect(deservesFinest(800, true, true)).toBe(false)
})
