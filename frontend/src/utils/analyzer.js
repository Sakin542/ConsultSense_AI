// Lightweight, in-browser heuristic analyzer used for the live demo and as the
// mock AI service. It mirrors the response shape of POST /api/v1/ai/* so the UI
// works unchanged once the FastAPI models are wired in.

const POSITIVE = [
  'good', 'great', 'excellent', 'support', 'agree', 'helpful', 'love', 'like', 'improve', 'improved',
  'better', 'benefit', 'safe', 'clean', 'affordable', 'efficient', 'welcome', 'happy', 'appreciate',
  'useful', 'fair', 'convenient', 'reliable', 'positive', 'excited', 'satisfied', 'best',
  'ভালো', 'চমৎকার', 'সুন্দর', 'সমর্থন', 'নিরাপদ',
]
const NEGATIVE = [
  'bad', 'poor', 'expensive', 'oppose', 'against', 'disagree', 'worse', 'worst', 'unfair', 'problem',
  'delay', 'delayed', 'crowded', 'dirty', 'unsafe', 'corrupt', 'costly', 'hate', 'reject', 'fail',
  'failed', 'difficult', 'lack', 'broken', 'angry', 'frustrated', 'disappointed', 'waste', 'not',
  'never', 'no', 'burden', 'harm', 'dangerous',
  'খারাপ', 'সমস্যা', 'ব্যয়বহুল', 'বিরোধী', 'অন্যায়',
]

const EMOTIONS = {
  Joy: ['happy', 'love', 'excited', 'great', 'wonderful', 'glad'],
  Anger: ['angry', 'outrageous', 'unacceptable', 'hate', 'corrupt'],
  Fear: ['afraid', 'worried', 'fear', 'unsafe', 'dangerous', 'risk', 'scared'],
  Sadness: ['sad', 'unfortunately', 'loss', 'suffer'],
  Frustration: ['frustrated', 'again', 'still', 'delay', 'delayed', 'waste', 'always'],
  Satisfaction: ['satisfied', 'appreciate', 'thank', 'helpful', 'efficient', 'good'],
  Disappointment: ['disappointed', 'expected', 'failed', 'worse', 'poor'],
  Surprise: ['surprised', 'unexpected', 'suddenly', 'wow'],
}

const ASPECTS = {
  Cost: ['cost', 'price', 'fare', 'fee', 'expensive', 'cheap', 'affordable', 'tax', 'budget', 'দাম'],
  'Service Quality': ['service', 'quality', 'staff', 'reliable', 'efficient', 'delay', 'delayed'],
  Accessibility: ['access', 'accessible', 'wheelchair', 'disabled', 'elderly', 'reach', 'ramp'],
  Safety: ['safe', 'safety', 'unsafe', 'dangerous', 'security', 'women', 'নিরাপদ'],
  Environment: ['green', 'pollution', 'tree', 'trees', 'climate', 'clean', 'air', 'park'],
  Privacy: ['privacy', 'data', 'consent', 'personal', 'surveillance'],
}

const STOPWORDS = new Set(
  ('a an the and or but if then so to of in on at for with by from is are was were be been it this that these those ' +
    'i we you they he she our your their my me us them as not no do does did have has had will would should could can ' +
    'very more most also just than there here what which who how why when where about into over under all any some ' +
    'its it\'s please need needs make much many such only other one two').split(' '),
)

const tokenize = (text) =>
  text
    .toLowerCase()
    // \p{M} keeps Bengali vowel signs (marks) attached to their letters
    .replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)

const sentenceScore = (tokens) =>
  tokens.reduce((s, t) => s + (POSITIVE.includes(t) ? 1 : 0) - (NEGATIVE.includes(t) ? 1 : 0), 0)

export function detectLanguage(text) {
  const bn = (text.match(/[ঀ-৿]/g) || []).length
  const latin = (text.match(/[a-zA-Z]/g) || []).length
  if (bn && latin) return { code: 'mixed', label: 'Bengali-English Mixed' }
  if (bn) return { code: 'bn', label: 'Bengali' }
  return { code: 'en', label: 'English' }
}

function classifyOpinion(text, score) {
  const t = text.toLowerCase()
  if (/\?\s*$|^(what|how|why|when|will|can|is|are|does|who)\b/m.test(t)) return 'Question'
  if (/\b(only if|provided that|as long as|on condition)\b/.test(t)) return 'Conditional Support'
  if (/\b(should|suggest|recommend|propose|could|would be better|instead)\b/.test(t)) return 'Suggestion'
  if (/\b(worried|concern|concerned|afraid|risk|fear)\b/.test(t)) return 'Concern'
  if (/\b(request|kindly|please provide|please add)\b/.test(t)) return 'Request'
  if (/\b(oppose|against|reject|disagree)\b/.test(t)) return 'Opposition'
  if (/\b(complain|complaint|terrible|unacceptable)\b/.test(t) || score <= -2) return 'Complaint'
  if (score > 0) return 'Support'
  return 'Neutral'
}

export function analyzeComment(text) {
  const clean = text.trim()
  const tokens = tokenize(clean)
  const pos = tokens.filter((t) => POSITIVE.includes(t))
  const neg = tokens.filter((t) => NEGATIVE.includes(t))
  const score = pos.length - neg.length

  let sentiment = 'neutral'
  if (pos.length && neg.length && Math.abs(score) <= 1) sentiment = 'mixed'
  else if (score > 0) sentiment = 'positive'
  else if (score < 0) sentiment = 'negative'

  const signal = pos.length + neg.length
  const confidence = Math.min(0.97, 0.55 + signal * 0.09 + Math.abs(score) * 0.04)

  const emotions = Object.entries(EMOTIONS)
    .map(([name, words]) => ({ name, hits: tokens.filter((t) => words.includes(t)).length }))
    .filter((e) => e.hits)
    .sort((a, b) => b.hits - a.hits)
  const totalHits = emotions.reduce((s, e) => s + e.hits, 0)
  const emotionScores = emotions.map((e) => ({ name: e.name, score: e.hits / totalHits }))

  const freq = {}
  tokens
    .filter((t) => t.length > 2 && !STOPWORDS.has(t))
    .forEach((t) => (freq[t] = (freq[t] || 0) + 1))
  const keywords = Object.entries(freq)
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .slice(0, 6)
    .map(([word]) => word)

  const sentences = clean.split(/(?<=[.!?।])\s+/)
  const aspects = Object.entries(ASPECTS)
    .map(([aspect, words]) => {
      const hits = sentences.filter((s) => tokenize(s).some((t) => words.includes(t)))
      if (!hits.length) return null
      const s = hits.reduce((acc, h) => acc + sentenceScore(tokenize(h)), 0)
      return { aspect, sentiment: s > 0 ? 'positive' : s < 0 ? 'negative' : 'neutral' }
    })
    .filter(Boolean)

  return {
    sentiment,
    confidence: Number(confidence.toFixed(2)),
    language: detectLanguage(clean),
    opinion: classifyOpinion(clean, score),
    emotion: emotionScores[0]?.name ?? 'Neutral',
    emotions: emotionScores,
    keywords,
    aspects,
    model_version: 'demo-lexicon-v1',
    explanation: {
      important_terms: [...new Set([...pos, ...neg])],
      positive_terms: [...new Set(pos)],
      negative_terms: [...new Set(neg)],
    },
  }
}
