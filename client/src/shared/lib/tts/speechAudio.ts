import { api } from '../../api/api'
import { getPiperAudio } from './piperAudio'
import { loadPiperSelections, type PiperRequest } from './piper'
import { EDGE_VOICES } from './voices'

export async function getSpeechAudio(request: PiperRequest, signal: AbortSignal, status: (message: string) => void): Promise<Blob> {
  signal.throwIfAborted()
  const voice = EDGE_VOICES[request.language].find((item) => item.id === request.voice) ??
    (request.voice === undefined ? EDGE_VOICES[request.language][0] : undefined)
  if (!voice) return getPiperAudio(request, signal, status)
  const text = request.text.trim()
  if (!text) throw new Error('Введите текст для озвучивания.')
  const query = new URLSearchParams({ text, lang: request.language, gender: voice.gender })
  const key = new URL(`/__edge_audio__/${voice.id}?${new URLSearchParams({ text })}`, location.origin).href
  let cache: Cache | undefined
  try {
    cache = await caches.open('vocabloop-edge-audio-v1')
    const cached = await cache.match(key)
    if (cached) return cached.blob()
  } catch { /* Online playback can work without storage. */ }
  signal.throwIfAborted()
  if (navigator.onLine) {
    try {
      status('Озвучка Edge…')
      const response = await fetch(`${api.defaults.baseURL}/tts?${query}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(50_000)]),
      })
      if (!response.ok) throw new Error(`Edge-TTS: HTTP ${response.status}`, { cause: response.status })
      if (!response.headers.get('Content-Type')?.includes('audio/mpeg')) throw new Error('Edge-TTS returned no audio')
      const audio = await response.blob()
      if (!audio.size) throw new Error('Empty Edge-TTS audio')
      signal.throwIfAborted()
      try { await cache?.put(key, new Response(audio, { headers: { 'Content-Type': 'audio/mpeg' } })) } catch { /* A full cache must not prevent playback. */ }
      return audio
    } catch (error) {
      signal.throwIfAborted()
      // Invalid input is not an outage: show the error instead of changing voices.
      if (error instanceof Error && typeof error.cause === 'number' && error.cause < 500) throw error
      console.warn(`Edge-TTS ${voice.id}: using Piper for this text only`, error)
    }
  }
  status('Edge недоступен — резервная озвучка Piper…')
  return getPiperAudio({ ...request, voice: loadPiperSelections()[request.language] }, signal, status)
}
