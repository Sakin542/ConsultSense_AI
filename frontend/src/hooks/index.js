import { useEffect, useRef, useState } from 'react'
import { useInView } from 'framer-motion'
import { errorMessage, fieldErrors } from '../api/client'

/** Animates a number from 0 to `target` once the element scrolls into view. */
export function useCountUp(target, duration = 1400) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.5 })
  const [value, setValue] = useState(0)

  useEffect(() => {
    if (!inView) return
    let frame
    const start = performance.now()
    const tick = (now) => {
      const p = Math.min((now - start) / duration, 1)
      setValue(target * (1 - Math.pow(1 - p, 3)))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [inView, target, duration])

  return [ref, value]
}

/** Cycles through words with a typewriter effect. */
export function useTypewriter(words, { typeMs = 70, holdMs = 1500 } = {}) {
  const [index, setIndex] = useState(0)
  const [text, setText] = useState('')
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    const word = words[index % words.length]
    let timeout
    if (!deleting && text === word) {
      timeout = setTimeout(() => setDeleting(true), holdMs)
    } else if (deleting && text === '') {
      setDeleting(false)
      setIndex((i) => i + 1)
    } else {
      timeout = setTimeout(
        () => setText(word.slice(0, text.length + (deleting ? -1 : 1))),
        deleting ? typeMs / 2 : typeMs,
      )
    }
    return () => clearTimeout(timeout)
  }, [text, deleting, index, words, typeMs, holdMs])

  return text
}

/** Runs an async loader and tracks loading / error state. */
export function useAsync(loader, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let alive = true
    setState((s) => ({ ...s, loading: true, error: null }))
    loader()
      .then((data) => alive && setState({ data, loading: false, error: null }))
      .catch((error) => alive && setState({ data: null, loading: false, error }))
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version])

  return {
    ...state,
    reload: () => setVersion((v) => v + 1),
    /** Changes the loaded data in place, for example after a saved edit. */
    setData: (change) => setState((s) => ({ ...s, data: typeof change === 'function' ? change(s.data) : change })),
  }
}

/** The value, once it has stopped changing. */
export function useDebounced(value, ms = 350) {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

/**
 * Runs actions such as "approve": one at a time, with the server's answer as a notice.
 * run(key, action) resolves to the result, or undefined when it failed.
 */
export function useAction() {
  const [busy, setBusy] = useState(null)
  const [notice, setNotice] = useState({ type: 'success', text: '' })
  const run = async (key, action, success) => {
    setBusy(key)
    setNotice({ type: 'success', text: '' })
    try {
      const result = await action()
      setNotice({ type: 'success', text: success ?? result?.message ?? '' })
      return result ?? true
    } catch (error) {
      const first = Object.values(fieldErrors(error))[0]
      setNotice({ type: 'error', text: first ?? errorMessage(error) })
      return undefined
    } finally {
      setBusy(null)
    }
  }
  return { busy, notice, run }
}
