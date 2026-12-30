import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Sparkles, Loader2, Languages, Tag as TagIcon, Brain, MessageCircleQuestion } from 'lucide-react'
import { aiService } from '../services'
import { useAction } from '../hooks'
import { FormAlert } from './auth/AuthShell'
import { SentimentBadge, ProvenanceBadge } from './ui/Badges'

const SAMPLES = [
  'The new fare plan is affordable for students, but buses are still delayed and crowded. You should add more routes.',
  'I am worried that my personal health data will be shared without consent. This is unacceptable.',
  'পার্কের পরিকল্পনা চমৎকার! More trees will make our city clean and green.',
  'Will the cyclone shelters be accessible for elderly and disabled people?',
]

function Highlighted({ text, positive, negative }) {
  const parts = text.split(/(\s+)/)
  return (
    <p className="leading-relaxed">
      {parts.map((p, i) => {
        const w = p.toLowerCase().replace(/[^\p{L}\p{M}\p{N}'-]/gu, '')
        if (positive.includes(w)) return <mark key={i} className="rounded bg-tint-green px-0.5 text-ink">{p}</mark>
        if (negative.includes(w)) return <mark key={i} className="rounded bg-tint-red px-0.5 text-ink">{p}</mark>
        return <span key={i}>{p}</span>
      })}
    </p>
  )
}

function Bar({ label, value, color, delay = 0 }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">{Math.round(value * 100)}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full border border-line bg-white">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color }}
          initial={{ width: 0 }}
          animate={{ width: `${value * 100}%` }}
          transition={{ duration: 0.8, delay, ease: [0.22, 1, 0.36, 1] }}
        />
      </div>
    </div>
  )
}

export default function LiveAnalyzer() {
  const [text, setText] = useState(SAMPLES[0])
  const [result, setResult] = useState(null)
  const [analyzed, setAnalyzed] = useState('')
  const { busy: loading, notice, run: act } = useAction()

  const run = async (e) => {
    e?.preventDefault()
    if (!text.trim()) return
    const r = await act('analyze', () => aiService.analyze(text), '')
    if (r) {
      setResult(r)
      setAnalyzed(text)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1.05fr_1fr]">
      <form onSubmit={run} className="card relative p-5 sm:p-7">
        <label htmlFor="demo-comment" className="label text-base">Write a consultation comment</label>
        <textarea
          id="demo-comment"
          rows={6}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="input resize-none text-base leading-relaxed"
          placeholder="Type in English, Bengali, or both…"
          maxLength={1000}
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {SAMPLES.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setText(s)}
              className="chip bg-cream font-medium transition-colors hover:bg-peach"
            >
              Sample {i + 1}
            </button>
          ))}
        </div>
        <button type="submit" className="btn btn-primary mt-5 w-full sm:w-auto" disabled={loading}>
          {loading ? <Loader2 className="animate-spin" size={18} /> : <Sparkles size={18} />}
          {loading ? 'Analyzing…' : 'Analyze with AI'}
        </button>
        <div className="mt-3"><FormAlert type={notice.type}>{notice.text}</FormAlert></div>
        <p className="mt-3 text-xs text-muted">Runs on the same AI service that reads consultation comments. This text is not saved.</p>
      </form>

      <div className="card relative min-h-[380px] overflow-hidden bg-cream p-5 sm:p-7">
        <AnimatePresence mode="wait">
          {!result && !loading && (
            <motion.div key="empty" exit={{ opacity: 0 }} className="grid h-full place-items-center text-center text-muted">
              <div>
                <Brain className="mx-auto mb-3" size={40} strokeWidth={1.5} />
                <p className="font-display text-lg font-semibold text-ink">Insights appear here</p>
                <p className="text-sm">Sentiment, emotion, opinion, aspects and keywords.</p>
              </div>
            </motion.div>
          )}
          {loading && (
            <motion.div key="loading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
              {[70, 45, 90, 60, 80].map((w, i) => (
                <div key={i} className="h-5 animate-pulse rounded-full bg-sand" style={{ width: `${w}%` }} />
              ))}
              <p className="pt-2 text-sm text-muted">Detecting language → preprocessing → classifying…</p>
            </motion.div>
          )}
          {result && !loading && (
            <motion.div
              key={analyzed}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-5"
            >
              <div className="flex flex-wrap items-center gap-2">
                <SentimentBadge value={result.sentiment} confidence={result.confidence} />
                <span className="chip bg-white"><MessageCircleQuestion size={13} /> {result.opinion}</span>
                <span className="chip bg-white"><Languages size={13} /> {result.language.label}</span>
                <ProvenanceBadge kind="ai" />
              </div>

              <div className="rounded-xl border border-dashed border-line bg-white p-3 text-sm">
                <p className="mb-1 text-xs font-semibold tracking-wider text-muted uppercase">Why? — highlighted terms</p>
                <Highlighted
                  text={analyzed}
                  positive={result.explanation.positive_terms}
                  negative={result.explanation.negative_terms}
                />
              </div>

              <div className="space-y-2.5">
                <p className="font-display font-semibold">Emotion signals</p>
                {result.emotions.length > 0 ? (
                  result.emotions.slice(0, 3).map((e, i) => (
                    <Bar key={e.name} label={e.name} value={e.score} color={['#138a72', '#c98a12', '#4c6ed1'][i]} delay={i * 0.1} />
                  ))
                ) : (
                  <p className="text-sm text-muted">No strong emotion detected.</p>
                )}
              </div>

              {result.aspects.length > 0 && (
                <div>
                  <p className="mb-2 font-display font-semibold">Aspect sentiment</p>
                  <div className="flex flex-wrap gap-2">
                    {result.aspects.map((a) => (
                      <span key={a.aspect} className="chip bg-white">
                        {a.aspect} →
                        <span className={a.sentiment === 'positive' ? 'text-pos' : a.sentiment === 'negative' ? 'text-neg' : 'text-muted'}>
                          {a.sentiment}
                        </span>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <p className="mb-2 flex items-center gap-1.5 font-display font-semibold"><TagIcon size={15} /> Keywords</p>
                <div className="flex flex-wrap gap-2">
                  {result.keywords.map((k, i) => (
                    <motion.span
                      key={k}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.2 + i * 0.05, type: 'spring', stiffness: 300 }}
                      className="chip bg-peach font-medium"
                    >
                      {k}
                    </motion.span>
                  ))}
                </div>
              </div>

              <p className="text-xs text-muted">model: {result.model_version}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
