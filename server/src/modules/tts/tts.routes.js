import { Router } from 'express'
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts'

export const EDGE_VOICES = {
  ru: { female: 'ru-RU-SvetlanaNeural', male: 'ru-RU-DmitryNeural' },
  uk: { female: 'uk-UA-PolinaNeural', male: 'uk-UA-OstapNeural' },
  de: { female: 'de-DE-KatjaNeural', male: 'de-DE-ConradNeural' },
  en: { female: 'en-US-AvaNeural', male: 'en-US-AndrewNeural' },
}

const router = Router()

router.get('/', async (req, res) => {
  const { text, lang, gender = 'female' } = req.query
  if (typeof text !== 'string' || !text.trim() || text.length > 1000 || typeof lang !== 'string' ||
      !Object.hasOwn(EDGE_VOICES, lang) || !['female', 'male'].includes(gender)) {
    return res.status(400).json({ error: 'Expected text (1–1000 characters), lang (ru/uk/de/en), gender (female/male).' })
  }
  const voice = EDGE_VOICES[lang][gender]
  const tts = new MsEdgeTTS({ connectionTimeoutMs: 10_000, synthesisTimeoutMs: 30_000 })
  const timeout = setTimeout(() => tts.close(), 45_000)
  const disconnect = () => { if (!res.writableEnded) tts.close() }
  res.on('close', disconnect)
  try {
    await tts.setMetadata(voice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3)
    // toStream accepts SSML text, so never pass user markup through.
    const escaped = text.trim().replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char])
    const { audioStream } = tts.toStream(escaped)
    const chunks = []
    for await (const chunk of audioStream) chunks.push(chunk)
    const audio = Buffer.concat(chunks)
    if (!audio.length) throw new Error('Empty Edge-TTS response')
    // Vercel's CDN cache key includes the complete query: text, language and gender.
    res.set('Cache-Control', 'public, max-age=86400, s-maxage=604800')
    res.type('audio/mpeg').send(audio)
  } catch (error) {
    console.error('Edge-TTS:', { voice, characters: text.length, error: error.message })
    if (!res.destroyed) res.status(503).set('Cache-Control', 'no-store').json({ error: 'Edge-TTS unavailable' })
  } finally {
    clearTimeout(timeout)
    res.off('close', disconnect)
    tts.close()
  }
})

export default router
