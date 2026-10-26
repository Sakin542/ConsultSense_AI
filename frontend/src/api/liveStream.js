// Simulated real-time comment stream, used until the backend pushes events over
// WebSocket. Each comment is analysed by the same analyzer the demo uses, so the
// sentiment, language and opinion shown live are computed, not hard-coded.
import { analyzeComment } from '../utils/analyzer'

const POOL = [
  { text: 'Student concessions are a great idea and will really help families.', consultation: 'Fare Revision 2026', topic: 'Concession Fares' },
  { text: 'Buses are still delayed and crowded every morning. Fix frequency first.', consultation: 'Fare Revision 2026', topic: 'Service Frequency' },
  { text: 'ভাড়া খুব ব্যয়বহুল, সাধারণ মানুষের জন্য এটা বড় সমস্যা।', consultation: 'Fare Revision 2026', topic: 'Fare & Affordability' },
  { text: 'You should introduce a capped monthly pass for daily commuters.', consultation: 'Fare Revision 2026', topic: 'Fare & Affordability' },
  { text: 'I am worried late-night buses are unsafe for women.', consultation: 'Fare Revision 2026', topic: 'Women’s Safety' },
  { text: 'Will wheelchair users get step-free access at every station?', consultation: 'Fare Revision 2026', topic: 'Accessibility' },
  { text: 'পার্কের পরিকল্পনা চমৎকার! More trees will make our city clean.', consultation: 'Green Spaces Policy', topic: 'Green Cover' },
  { text: 'Protecting existing parks is the best part of this policy. Fully support it.', consultation: 'Green Spaces Policy', topic: 'Green Cover' },
  { text: 'The green-cover target is good but there is no budget for maintenance.', consultation: 'Green Spaces Policy', topic: 'Funding' },
  { text: 'Air pollution near schools is dangerous. Plant trees there first.', consultation: 'Green Spaces Policy', topic: 'Air Quality' },
  { text: 'Records should never be shared without my consent.', consultation: 'Digital Health Records', topic: 'Data Privacy' },
  { text: 'Digital records will make hospital visits more efficient and reliable.', consultation: 'Digital Health Records', topic: 'Data Privacy' },
  { text: 'Can patients withdraw consent later?', consultation: 'Digital Health Records', topic: 'Consent' },
  { text: 'Publish an audit log so we can see who accessed our data.', consultation: 'Digital Health Records', topic: 'Data Privacy' },
  { text: 'Shelters ভালো কিন্তু maintenance খুব খারাপ।', consultation: 'Coastal Resilience Plan', topic: 'Cyclone Shelters' },
  { text: 'Early warning SMS alerts saved our village last year. Great work.', consultation: 'Coastal Resilience Plan', topic: 'Early Warning' },
  { text: 'Free school meals are a wonderful benefit for poor families.', consultation: 'School Meal Programme', topic: 'Nutrition' },
  { text: 'Please source meals from local farmers instead of big suppliers.', consultation: 'School Meal Programme', topic: 'Local Sourcing' },
  { text: 'Food quality last year was poor. Who will monitor it?', consultation: 'School Meal Programme', topic: 'Quality' },
  { text: 'I disagree with the distance-based fare model, it is unfair to outer suburbs.', consultation: 'Fare Revision 2026', topic: 'Fare & Affordability' },
]

const NAMES = ['Nusrat J.', 'Rahim U.', 'Farhana K.', 'Tanvir A.', 'Mitu S.', 'Arif H.', 'Sadia R.', 'Imran K.', 'Lamia T.', 'Jamal B.']
const LANG_SHORT = { en: 'EN', bn: 'বাংলা', mixed: 'Mixed' }

let seq = 0
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]

function makeComment(at = Date.now()) {
  const base = pick(POOL)
  const a = analyzeComment(base.text)
  const anonymous = Math.random() < 0.3
  return {
    id: `live-${++seq}`,
    at,
    author: anonymous ? 'Anonymous' : pick(NAMES),
    anonymous,
    text: base.text,
    consultation: base.consultation,
    topic: base.topic,
    sentiment: a.sentiment,
    confidence: a.confidence,
    opinion: a.opinion,
    language: LANG_SHORT[a.language.code],
  }
}

/** Emits a short backlog, then a new comment every ~2–4s. Pauses while the tab is hidden. */
export function startMockStream(onComment, { backlog = 4 } = {}) {
  const now = Date.now()
  for (let i = backlog; i > 0; i--) onComment(makeComment(now - i * 7000))

  let timer
  const schedule = () => {
    timer = setTimeout(() => {
      if (!document.hidden) onComment(makeComment())
      schedule()
    }, 2000 + Math.random() * 2000)
  }
  schedule()
  return () => clearTimeout(timer)
}
