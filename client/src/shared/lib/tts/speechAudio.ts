import { api } from '../../api/api'
import { getPiperAudio } from './piperAudio'
import { loadPiperSelections, type PiperRequest } from './piper'
import { EDGE_VOICES } from './voices'

let retryAfter = 0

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
  if (navigator.onLine && Date.now() >= retryAfter) {
    try {
      status('Озвучка Edge…')
      const response = await fetch(`${api.defaults.baseURL}/tts?${query}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(15_000)]),
      })
      if (!response.ok || !response.headers.get('Content-Type')?.includes('audio/mpeg')) throw new Error('Edge-TTS unavailable')
      const audio = await response.blob()
      if (!audio.size) throw new Error('Empty Edge-TTS audio')
      signal.throwIfAborted()
      try { await cache?.put(key, new Response(audio, { headers: { 'Content-Type': 'audio/mpeg' } })) } catch { /* A full cache must not prevent playback. */ }
      return audio
    } catch {
      signal.throwIfAborted()
      // One failed request pauses network attempts for the rest of a short preparation.
      retryAfter = Date.now() + 60_000
    }
  }
  status('Edge недоступен — резервная озвучка Piper…')
  return getPiperAudio({ ...request, voice: loadPiperSelections()[request.language] }, signal, status)
}
