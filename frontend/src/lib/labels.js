// Fixed value lists shared with the API (backend/app/Enums) and small formatters.

export const SENTIMENTS = ['positive', 'neutral', 'mixed', 'negative']
export const EMOTIONS = ['satisfaction', 'joy', 'hope', 'surprise', 'concern', 'fear', 'frustration', 'anger', 'sadness', 'disappointment']
export const OPINIONS = ['support', 'opposition', 'neutral', 'conditional', 'suggestion', 'complaint', 'question', 'request', 'concern']
export const REPORT_REASONS = ['spam', 'abusive', 'hate_speech', 'misinformation', 'off_topic', 'personal_information', 'other']
export const STAKEHOLDERS = ['citizen', 'student', 'farmer', 'worker', 'business', 'ngo', 'academic', 'government', 'other']
export const LANGUAGES = { en: 'English', bn: 'Bengali', mixed: 'Bengali-English mixed', und: 'Unknown' }

export const DISTRICTS = [
  'Bagerhat', 'Bandarban', 'Barguna', 'Barishal', 'Bhola', 'Bogura', 'Brahmanbaria', 'Chandpur', 'Chapai Nawabganj', 'Chattogram', 'Chuadanga',
  'Cumilla', "Cox's Bazar", 'Dhaka', 'Dinajpur', 'Faridpur', 'Feni', 'Gaibandha', 'Gazipur', 'Gopalganj', 'Habiganj', 'Jamalpur', 'Jashore',
  'Jhalokati', 'Jhenaidah', 'Joypurhat', 'Khagrachhari', 'Khulna', 'Kishoreganj', 'Kurigram', 'Kushtia', 'Lakshmipur', 'Lalmonirhat', 'Madaripur',
  'Magura', 'Manikganj', 'Meherpur', 'Moulvibazar', 'Munshiganj', 'Mymensingh', 'Naogaon', 'Narail', 'Narayanganj', 'Narsingdi', 'Natore',
  'Netrokona', 'Nilphamari', 'Noakhali', 'Pabna', 'Panchagarh', 'Patuakhali', 'Pirojpur', 'Rajbari', 'Rajshahi', 'Rangamati', 'Rangpur',
  'Satkhira', 'Shariatpur', 'Sherpur', 'Sirajganj', 'Sunamganj', 'Sylhet', 'Tangail', 'Thakurgaon',
]

/** "hate_speech" -> "Hate speech" */
export const humanize = (value) => (value ? value[0].toUpperCase() + value.slice(1).replaceAll('_', ' ') : '')

export function timeAgo(iso, now = Date.now()) {
  const minutes = Math.max(0, Math.round((now - new Date(iso)) / 60000))
  if (minutes < 1) return 'just now'
  if (minutes < 60) return `${minutes}m ago`
  if (minutes < 1440) return `${Math.round(minutes / 60)}h ago`
  return `${Math.round(minutes / 1440)}d ago`
}

export const formatDate = (iso) => (iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Not set')

/** Whole days until a date, counting today; null without a date. */
export const daysLeft = (end, now = Date.now()) => (end ? Math.ceil((new Date(`${end}T23:59:59`) - now) / 86400000) : null)

const COVERS = [
  [/transport|road|traffic/i, 'metro-rail'], [/waste|recycl/i, 'waste'], [/environment|river|green/i, 'ramna-park'], [/health/i, 'community-clinic'],
  [/education|school/i, 'primary-school'], [/safety|disaster|climate/i, 'cyclone-shelter'], [/urban|housing/i, 'apartments'], [/digital|data/i, 'ict-tower'],
]

/** A consultation's own picture, or one that fits its category. */
export const coverImage = (c) => c.image || `/images/bd/${COVERS.find(([pattern]) => pattern.test(c.category))?.[1] ?? 'library'}.jpg`
