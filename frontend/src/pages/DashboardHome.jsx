import { Link, useOutletContext } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  ClipboardList, MessageSquareText, Reply, Users, Star, Aperture, TrendingUp, Clock, Smile, CalendarDays,
  ArrowRight, PlayCircle, Loader2,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useAsync } from '../hooks'
import { consultationService } from '../services'
import {
  Panel, StatCard, RecommendedItem, SentimentDonut, sentimentShare, TopicBars, topicShare, ActivityList, ProfileSummary,
} from '../components/dashboard/Widgets'

const ART = '/images/dashboard'
const fmtDay = (d) => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

function MonthRange() {
  const now = new Date()
  const start = new Date(now.getFullYear(), now.getMonth(), 1)
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
  return (
    <span className="inline-flex items-center gap-2.5 rounded-lg border border-line bg-white px-4 py-2 text-xs shadow-soft">
      <CalendarDays size={16} /> {fmtDay(start)} – {fmtDay(end)}
    </span>
  )
}

function Welcome({ name }) {
  return (
    <section className="relative flex min-h-36 items-end justify-between gap-4">
      <img src={`${ART}/leaf-corner.png`} alt="" className="absolute -top-6 -left-7 hidden w-14 animate-sway sm:block" />
      <motion.div className="pb-4 sm:pl-6" initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <h1 className="text-3xl font-bold tracking-tight sm:text-[2rem]">
          Welcome back, <span className="capitalize">{name}</span>!
        </h1>
        <p className="mt-3 max-w-md leading-relaxed text-ink/80">
          Your voice matters! Be a part of consultations and help shape <b className="font-semibold">a better</b> tomorrow
          for our communities.
        </p>
      </motion.div>
      <motion.img
        src={`${ART}/welcome-citizen.png`}
        alt="A citizen beside a government building, saying: your opinion counts!"
        className="-mb-1 hidden h-36 w-auto shrink-0 md:block"
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.6, delay: 0.15 }}
      />
    </section>
  )
}

function InsightsBanner() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay: 0.3 }}
      className="relative overflow-hidden rounded-2xl bg-linear-to-r from-[#eaf3fd] via-[#eef6fd] to-[#f4f9fd] px-6 py-6 sm:pl-16"
    >
      <img src={`${ART}/leaf-corner.png`} alt="" className="absolute bottom-3 left-2 hidden w-11 -scale-x-100 sm:block" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center">
        <div className="lg:shrink-0">
          <h2 className="text-xl leading-snug font-bold">AI-Powered Insights<br className="hidden sm:block" /> for Stronger Communities</h2>
          <p className="mt-2 text-sm text-ink/75">Your feedback drives better decisions.</p>
        </div>
        {/* Decorative skyline fills whatever room the text and buttons leave. */}
        <div className="hidden min-w-0 flex-1 self-stretch xl:-my-6 xl:flex xl:items-end xl:justify-center">
          <img src={`${ART}/banner-skyline.png`} alt="" className="max-h-28 w-full max-w-sm object-contain object-bottom" />
        </div>
        <div className="flex flex-wrap gap-3 lg:ml-auto lg:shrink-0 lg:flex-nowrap">
          <Link to="/consultations" className="btn rounded-full border-[#14213a] bg-[#14213a] px-7 text-sm font-medium text-white hover:-translate-y-0.5">
            Explore Consultations <ArrowRight size={17} />
          </Link>
          <Link to="/#how-it-works" className="btn rounded-full bg-white px-6 text-sm font-medium hover:bg-cream">
            <PlayCircle size={18} className="fill-ink text-white" /> How It Works
          </Link>
        </div>
      </div>
    </motion.section>
  )
}

export default function DashboardHome() {
  const { user } = useAuth()
  const { data: dash } = useOutletContext()
  const { data: consultations, loading } = useAsync(() => consultationService.list(), [])

  const list = consultations ?? []
  const newest = (a, b) => new Date(b.startDate) - new Date(a.startDate)
  // Two open consultations to join now, plus one that is about to open.
  const recommended = [
    ...list.filter((c) => ['published', 'closing'].includes(c.status)).sort(newest).slice(0, 2),
    ...list.filter((c) => c.status === 'review').sort(newest).slice(0, 1),
  ]
  const s = dash?.stats

  return (
    <div className="mx-auto grid max-w-screen-2xl gap-4 xl:grid-cols-[minmax(0,1fr)_18.5rem]">
      <div className="min-w-0 space-y-4">
        <div className="flex justify-end xl:hidden"><MonthRange /></div>
        <Welcome name={user?.name} />

        <div className="grid grid-cols-2 gap-3 sm:gap-4 2xl:grid-cols-4">
          {s ? (
            <>
              <StatCard icon={ClipboardList} tone="amber" label="Consultations Participated In" art={`${ART}/stat-participated.png`} {...s.participated} />
              <StatCard icon={MessageSquareText} tone="green" label="Feedback Submitted" art={`${ART}/stat-feedback.png`} {...s.feedback} delay={0.05} />
              <StatCard icon={Reply} tone="blue" label="Replies Received" art={`${ART}/stat-replies.png`} {...s.replies} delay={0.1} />
              <StatCard icon={Users} tone="green" label="Active Discussions" art={`${ART}/stat-discussions.png`} {...s.discussions} delay={0.15} />
            </>
          ) : (
            [0, 1, 2, 3].map((i) => <div key={i} className="card h-44 animate-pulse bg-cream" />)
          )}
        </div>

        <div className="grid gap-4 2xl:grid-cols-[1.5fr_1fr]">
          <Panel icon={Star} title="Recommended Consultations" action={{ to: '/consultations', label: 'View All' }} delay={0.1}>
            {loading ? (
              <div className="grid place-items-center py-16"><Loader2 className="animate-spin" /></div>
            ) : (
              <ul>{recommended.map((c, i) => <RecommendedItem key={c.id} c={c} delay={0.15 + i * 0.08} />)}</ul>
            )}
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-1 2xl:content-start">
            <Panel icon={Aperture} title="Sentiment Analysis" action={{ to: '/dashboard/analytics', label: 'View Details' }} delay={0.15}>
              {list.length ? <SentimentDonut share={sentimentShare(list)} /> : <div className="h-40 animate-pulse rounded-xl bg-cream" />}
            </Panel>
            <Panel icon={TrendingUp} title="Trending Topics" delay={0.2}>
              {list.length ? <TopicBars topics={topicShare(list)} /> : <div className="h-48 animate-pulse rounded-xl bg-cream" />}
            </Panel>
          </div>
        </div>

      </div>

      <aside className="flex flex-col gap-4">
        <div className="hidden min-h-20 items-start justify-end pt-1 xl:flex"><MonthRange /></div>
        <Panel icon={Clock} title="Recent Activity" action={{ to: '/dashboard/notifications', label: 'View All' }} delay={0.1}>
          {dash ? <ActivityList items={dash.activity} /> : <div className="h-72 animate-pulse rounded-xl bg-cream" />}
        </Panel>
        <Panel icon={Smile} title="Your Profile" action={{ to: '/dashboard/profile', label: 'View Profile' }} delay={0.15}>
          <ProfileSummary user={user} />
        </Panel>
      </aside>

      <div className="flex items-end gap-6 xl:col-span-2">
        <div className="min-w-0 flex-1"><InsightsBanner /></div>
        <img
          src={`${ART}/real-change-note.png`}
          alt="Real people. Real feedback. Real change."
          className="-mt-10 hidden w-36 shrink-0 xl:block"
        />
      </div>
    </div>
  )
}
