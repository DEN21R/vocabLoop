import { getPiperVoice, loadPiperSelections, savePiperSelections, type PiperLanguage, type PiperSelections } from './piper'

export const EDGE_VOICES = {
  ru: [
    { id: 'ru-RU-SvetlanaNeural', gender: 'female', label: 'Svetlana — женский · Edge' },
    { id: 'ru-RU-DmitryNeural', gender: 'male', label: 'Dmitry — мужской · Edge' },
  ],
  uk: [
    { id: 'uk-UA-PolinaNeural', gender: 'female', label: 'Polina — жіночий · Edge' },
    { id: 'uk-UA-OstapNeural', gender: 'male', label: 'Ostap — чоловічий · Edge' },
  ],
  de: [
    { id: 'de-DE-KatjaNeural', gender: 'female', label: 'Katja — женский · Edge' },
    { id: 'de-DE-ConradNeural', gender: 'male', label: 'Conrad — мужской · Edge' },
  ],
  en: [
    { id: 'en-US-AvaNeural', gender: 'female', label: 'Ava — женский · Edge' },
    { id: 'en-US-AndrewNeural', gender: 'male', label: 'Andrew — мужской · Edge' },
  ],
} as const

const KEY = 'vocabloop.tts.voices.v1'
export function loadVoiceSelections(): PiperSelections {
  const choices = Object.fromEntries(Object.entries(EDGE_VOICES).map(([lang, voices]) => [lang, voices[0].id])) as PiperSelections
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    for (const lang of Object.keys(choices) as PiperLanguage[]) {
      const id = saved[lang]
      if (typeof id === 'string' && (EDGE_VOICES[lang].some((voice) => voice.id === id) || getPiperVoice(lang, id))) choices[lang] = id
    }
  } catch { /* Keep Edge defaults when storage is unavailable. */ }
  return choices
}

export function saveVoiceSelections(choices: PiperSelections) {
  try { localStorage.setItem(KEY, JSON.stringify(choices)) } catch { /* Storage is optional. */ }
  const piper = loadPiperSelections()
  for (const lang of Object.keys(piper) as PiperLanguage[]) {
    if (getPiperVoice(lang, choices[lang])) piper[lang] = choices[lang]
  }
  savePiperSelections(piper)
}
