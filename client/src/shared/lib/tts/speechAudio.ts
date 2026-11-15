import { api } from '../../api/api'
import { getPiperAudio } from './piperAudio'
import { loadPiperSelections, type PiperRequest } from './piper'
import { FISH_VOICES } from './voices'

export async function getSpeechAudio(request: PiperRequest, signal: AbortSignal, status: (message: string) => void): Promise<Blob> {
  signal.throwIfAborted()
  const voice = FISH_VOICES[request.language].find((item) => item.id === request.voice) ??
    (request.voice === undefined ? FISH_VOICES[request.language][0] : undefined)
  if (!voice) return getPiperAudio(request, signal, status)
  const text = request.text.trim()
  if (!text) throw new Error('Введите текст для озвучивания.')
  const query = new URLSearchParams({ text, lang: request.language, gender: voice.gender, voice: voice.id, provider: 'fish-s2.1-pro-free' })
  const key = new URL(`/__fish_s2.1-pro-free_audio__/${request.language}/${voice.id}?${new URLSearchParams({ text, voice: voice.id })}`, location.origin).href
  let cache: Cache | undefined
  try {
    cache = await caches.open('vocabloop-fish-s2.1-pro-free-audio-v1')
    const cached = await cache.match(key)
    if (cached) return cached.blob()
  } catch { /* Online playback can work without storage. */ }
  signal.throwIfAborted()
  for (let attempt = 0; navigator.onLine && attempt < 2; attempt++) {
    try {
      status(`Озвучка Fish Audio — ${voice.label}, попытка ${attempt + 1}/2…`)
      const response = await fetch(`${api.defaults.baseURL}/tts?${query}`, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(25_000)]),
      })
      if (!response.ok || !response.headers.get('Content-Type')?.includes('audio/mpeg')) throw new Error('Fish Audio unavailable')
      const audio = await response.blob()
      if (!audio.size) throw new Error('Empty Fish Audio audio')
      signal.throwIfAborted()
      try { await cache?.put(key, new Response(audio, { headers: { 'Content-Type': 'audio/mpeg' } })) } catch { /* A full cache must not prevent playback. */ }
      return audio
    } catch {
      signal.throwIfAborted()
    }
  }
  signal.throwIfAborted()
  status('Fish Audio недоступен — резервная озвучка Piper…')
  return getPiperAudio({ ...request, voice: loadPiperSelections()[request.language] }, signal, status)
}
