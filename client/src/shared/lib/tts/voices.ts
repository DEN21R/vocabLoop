import { getPiperVoice, loadPiperSelections, savePiperSelections, type PiperLanguage, type PiperSelections } from './piper'

export const FISH_VOICES = {
  ru: [
    { id: 'bf75c2e80b0e441485eeec20330a75fa', gender: 'female', label: 'Полина — женский · Fish Audio' },
    { id: 'b871e425b6c0442baa5cf73f6c336bbe', gender: 'male', label: 'Артём — мужской · Fish Audio' },
  ],
  uk: [
    { id: '79b776e12bf0445fbcaebc736ff9a4c8', gender: 'female', label: 'Молодий жіночий голос UA · Fish Audio' },
    { id: '43aa1ccf4746451ebdecc9c9168adfdd', gender: 'male', label: 'Молодий Чоловік — чоловічий · Fish Audio' },
  ],
  de: [
    { id: '3937b44b604249f18b94913daef94043', gender: 'female', label: 'Lena — женский · Fish Audio' },
    { id: '7b7c88bf825a4ab3bca27d55c26ddf16', gender: 'male', label: 'Leon — мужской · Fish Audio' },
  ],
  en: [
    { id: '933563129e564b19a115bedd57b7406a', gender: 'female', label: 'Sarah — женский · Fish Audio' },
    { id: 'bf322df2096a46f18c579d0baa36f41d', gender: 'male', label: 'Adrian — мужской · Fish Audio' },
  ],
} as const

const KEY = 'vocabloop.fish.voices.v1'
export function loadVoiceSelections(): PiperSelections {
  const choices = Object.fromEntries(Object.entries(FISH_VOICES).map(([lang, voices]) => [lang, voices[0].id])) as PiperSelections
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    for (const lang of Object.keys(choices) as PiperLanguage[]) {
      const id = saved[lang]
      if (typeof id === 'string' && (FISH_VOICES[lang].some((voice) => voice.id === id) || getPiperVoice(lang, id))) choices[lang] = id
    }
  } catch { /* Keep Fish Audio defaults when storage is unavailable. */ }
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
