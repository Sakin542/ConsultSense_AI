import { useEffect, useRef, useState } from 'react'

const Recognition = typeof window === 'undefined' ? undefined : (window.SpeechRecognition ?? window.webkitSpeechRecognition)

/**
 * Speech to text with the browser's own recogniser. Some browsers send the audio to
 * their maker's servers, which the page tells people before they start.
 */
export function useDictation(onText) {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')
  const recognition = useRef(null)
  const callback = useRef(onText)
  callback.current = onText

  useEffect(() => () => recognition.current?.abort(), [])

  const start = (lang) => {
    setError('')
    const r = new Recognition()
    r.lang = lang
    r.continuous = true
    r.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) callback.current(event.results[i][0].transcript.trim())
      }
    }
    r.onerror = (event) => setError(event.error === 'not-allowed' ? 'Allow the microphone to use voice input.' : 'Voice input stopped. Please try again.')
    r.onend = () => setListening(false)
    recognition.current = r
    r.start()
    setListening(true)
  }

  return { supported: Boolean(Recognition), listening, error, start, stop: () => recognition.current?.stop() }
}

/** Reads text aloud, or stops when something is already being read. */
export function readAloud(text, lang) {
  if (window.speechSynthesis.speaking) return window.speechSynthesis.cancel()
  const speech = new SpeechSynthesisUtterance(text)
  speech.lang = lang
  window.speechSynthesis.speak(speech)
}
export const canReadAloud = typeof window !== 'undefined' && 'speechSynthesis' in window
