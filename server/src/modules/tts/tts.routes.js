import { Router } from 'express'

const FISH_VOICES = {
  ru: { female: 'bf75c2e80b0e441485eeec20330a75fa', male: 'b871e425b6c0442baa5cf73f6c336bbe' },
  uk: { female: '79b776e12bf0445fbcaebc736ff9a4c8', male: '43aa1ccf4746451ebdecc9c9168adfdd' },
  de: { female: '3937b44b604249f18b94913daef94043', male: '7b7c88bf825a4ab3bca27d55c26ddf16' },
  en: { female: '933563129e564b19a115bedd57b7406a', male: 'bf322df2096a46f18c579d0baa36f41d' },
}

const router = Router()

router.get('/', async (req, res) => {
  const { text, lang, gender = 'female' } = req.query
  if (typeof text !== 'string' || !text.trim() || text.length > 1000 || typeof lang !== 'string' ||
      !Object.hasOwn(FISH_VOICES, lang) || !['female', 'male'].includes(gender)) {
    return res.status(400).json({ error: 'Expected text (1–1000 characters), lang (ru/uk/de/en), gender (female/male).' })
  }
  const key = process.env.FISH_AUDIO_API_KEY
  if (!key) return res.status(503).set('Cache-Control', 'no-store').json({ error: 'Fish Audio is not configured' })
  const voice = FISH_VOICES[lang][gender]
  try {
    const response = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        model: 's2.1-pro-free',
      },
      body: JSON.stringify({ text: text.trim(), reference_id: voice, format: 'mp3' }),
      signal: AbortSignal.timeout(20_000),
    })
    if (!response.ok) return res.status(response.status).set('Cache-Control', 'no-store').json({ error: 'Fish Audio unavailable' })
    const audio = Buffer.from(await response.arrayBuffer())
    if (!audio.length) throw new Error('Empty audio')
    res.set('Cache-Control', 'public, max-age=86400, s-maxage=604800')
    res.type('audio/mpeg').send(audio)
  } catch {
    if (!res.destroyed) res.status(503).set('Cache-Control', 'no-store').json({ error: 'Fish Audio unavailable' })
  }
})

export default router
