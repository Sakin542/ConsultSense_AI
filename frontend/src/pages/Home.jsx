import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useReducedMotion } from 'framer-motion'
import {
  ArrowRight, Play, MessagesSquare, Brain, Smile, Layers, Lightbulb, HelpCircle, GitCompareArrows,
  TrendingUp, ShieldCheck, Languages, UserCheck, Users, Gavel, BarChart3, Eye, Cpu, Target, Telescope, Unlock,
  Clock, Scale,
} from 'lucide-react'
import { WordReveal, RotatingWords, Marker } from '../components/ui/AnimatedText'
import { CommentJourneyCard, QuickLinksCard, SignalsCard, ReviewLoopCard, TakePartCard } from '../components/visuals/InfoCards'
import { Reveal, Stagger, item } from '../components/ui/Motion'
import SectionHeading from '../components/ui/SectionHeading'
import HeroVisual from '../components/home/HeroVisual'
import HeroBackground from '../components/home/HeroBackground'
import { Leaf, Burst, HandNote, Scribble, IconBubble } from '../components/ui/Decor'
import { ConsultationCard, CardSkeleton } from './Consultations'
import { consultationService } from '../services'
import { useAsync, useTypewriter } from '../hooks'
import { useLiveFeed } from '../hooks/useLiveFeed'

const TYPE_WORDS = ['Collect Feedback', 'Analyze Sentiment', 'Discover Topics', 'Extract Suggestions', 'Generate Insights']
const TONES = ['blue', 'purple', 'green', 'amber', 'red']

function Hero() {
  const typed = useTypewriter(TYPE_WORDS)
  const live = useLiveFeed()
  return (
    <section className="relative isolate mx-auto max-w-7xl px-4 pt-10 pb-24 sm:px-6 lg:pt-16">
      <HeroBackground />
      <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_1fr]">
        <div className="relative">
          <Leaf className="absolute -top-6 -left-2 hidden w-12 animate-sway lg:block" />
          <div className="relative mb-5 flex items-start gap-1 lg:pl-14">
            <HandNote rotate={-7}>Your feedback<br />shapes a better<br />tomorrow</HandNote>
            <Burst className="w-7 -rotate-12" />
          </div>

          <h1 className="text-[2.6rem] leading-[1.05] font-extrabold sm:text-6xl xl:text-[3.6rem]">
            <WordReveal immediate delay={0.1} text={'Every Voice Matters.\nTurn Feedback\nInto Insight.'} accents={{ 'Insight.': 'text-shine' }} />
          </h1>
          <Scribble className="mt-2 h-4 w-52" />

          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
            <p className="mt-5 max-w-lg text-lg text-ink/75">
              AI-powered public consultation and community feedback intelligence — so every citizen’s voice is read,
              understood and reflected in the decisions that shape their community.
            </p>
            <p className="mt-2 h-7 font-display font-semibold text-blue">
              › {typed}
              <span className="ml-0.5 inline-block h-5 w-0.5 animate-pulse bg-blue align-middle" />
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/consultations" className="btn btn-primary">
                Explore Consultations <ArrowRight size={18} />
              </Link>
              <a href="#how-it-works" className="btn btn-ghost">
                <span className="grid size-6 place-items-center rounded-full bg-ink text-white">
                  <Play size={11} className="fill-white" />
                </span>
                How It Works
              </a>
            </div>
          </motion.div>
        </div>

        <HeroVisual live={live} />
      </div>
    </section>
  )
}

function Community() {
  const { data, loading } = useAsync(() => consultationService.list(), [])
  const featured = (data ?? []).filter((c) => ['published', 'closing', 'review'].includes(c.status)).slice(0, 3)
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6">
      <div className="grid gap-10 lg:grid-cols-[0.75fr_2.25fr]">
        <div className="relative">
          <Burst className="mb-2 w-9 rotate-[-100deg]" color="#3b6fd8" />
          <Reveal>
            <h2 className="text-4xl leading-[1.05] font-extrabold sm:text-5xl">
              Listen to the <RotatingWords words={['community.', 'citizens.', 'public.', 'people.']} wordClassName="text-shine" />
            </h2>
            <p className="mt-5 text-ink/75">
              Explore ongoing consultations, share your views, and help shape policies that build stronger, healthier
              and more inclusive communities.
            </p>
            <Scribble className="mt-5 h-5 w-44" />
            <Link to="/consultations" className="mt-6 inline-flex items-center gap-1.5 font-display font-semibold text-blue hover:underline">
              See all consultations <ArrowRight size={16} />
            </Link>
          </Reveal>
        </div>
        <div className="relative">
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {loading
              ? [0, 1, 2].map((i) => <CardSkeleton key={i} />)
              : featured.map((c) => <ConsultationCard key={c.id} c={c} />)}
          </div>
          <div className="pointer-events-none absolute -top-26 -right-2 hidden items-start gap-1 2xl:flex">
            <HandNote rotate={-8}>Real people.<br />Real feedback.<br />Real change.</HandNote>
          </div>
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  { icon: Users, title: 'Collect', text: 'Citizens share their opinions through consultations and comments.', tone: 'blue' },
  { icon: Cpu, title: 'Analyze', text: 'AI processes the feedback for sentiment, emotion, topics and keywords.', tone: 'purple' },
  { icon: BarChart3, title: 'Discover', text: 'Get clear insights, trends and the key issues people care about.', tone: 'green' },
  { icon: Target, title: 'Act', text: 'Help decision-makers create better policies and services.', tone: 'amber' },
]

const RING = { blue: 'bg-[#3b6fd8]', purple: 'bg-[#7c4ddb]', green: 'bg-[#1d8a55]', amber: 'bg-[#c47a06]' }

/** Index of the step currently in the spotlight; walks 0 → last on a loop. */
function useActiveStep(count, ms = 1800) {
  const [active, setActive] = useState(0)
  const reduce = useReducedMotion()
  useEffect(() => {
    if (reduce) return
    const t = setInterval(() => setActive((n) => (n + 1) % count), ms)
    return () => clearInterval(t)
  }, [count, ms, reduce])
  return active
}

function HowItWorks() {
  const active = useActiveStep(STEPS.length)
  return (
    <section id="how-it-works" className="scroll-mt-32 border-y border-line bg-peach-soft/80 py-20">
      <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[0.75fr_2.25fr]">
        <div>
          <Burst className="mb-2 w-9 rotate-[-100deg]" />
          <h2 className="text-4xl font-extrabold sm:text-5xl">
            <WordReveal text="How It Works" accents={{ Works: 'text-shine' }} />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-4 text-ink/75">From public feedback to actionable insights — in a few simple steps.</p>
          </Reveal>
          <div className="pointer-events-none mt-10 hidden items-end gap-2 xl:flex">
            <HandNote rotate={-10}>Better<br />communities<br />start with<br />your voice.</HandNote>
            <Leaf className="w-12 animate-sway" />
          </div>
        </div>
        <div className="relative">
          <Stagger className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
            {STEPS.map(({ icon, title, text, tone }, i) => {
              const on = i === active
              return (
                <motion.div key={title} variants={item} className="relative text-center">
                  <motion.div
                    className="relative mx-auto w-fit"
                    animate={{ y: on ? -8 : 0, scale: on ? 1.08 : 1 }}
                    whileHover={{ rotate: [0, -6, 6, 0] }}
                    transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                  >
                    {on && (
                      <span className={`absolute inset-0 animate-ping rounded-full opacity-25 ${RING[tone]}`} aria-hidden="true" />
                    )}
                    <IconBubble
                      icon={icon}
                      tone={tone}
                      size="size-20"
                      iconSize={30}
                      className={`relative transition-shadow duration-500 ${on ? 'shadow-lift' : ''}`}
                    />
                  </motion.div>
                  {i < STEPS.length - 1 && (
                    <motion.span
                      className="absolute top-8 -right-5 hidden lg:block"
                      animate={{ x: [0, 6, 0] }}
                      transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut', delay: i * 0.25 }}
                      aria-hidden="true"
                    >
                      <ArrowRight className={`transition-colors duration-500 ${on ? 'text-blue' : 'text-muted/60'}`} size={22} />
                    </motion.span>
                  )}
                  <p className={`mt-4 font-display text-lg font-bold transition-colors duration-500 ${on ? 'text-blue' : ''}`}>
                    0{i + 1}. {title}
                  </p>
                  <p className="mx-auto mt-1 max-w-60 text-sm text-muted">{text}</p>
                </motion.div>
              )
            })}
          </Stagger>
          <Reveal className="mx-auto mt-14 max-w-3xl text-center text-sm text-muted">
            <p>
              Raw comments arrive in English, Bengali or a mix of both. They are moderated for spam and duplicates,
              then normalised and passed through a set of NLP models. High-confidence results flow straight into
              analytics; uncertain ones are routed to a human reviewer before anything reaches a report.
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

function Problem() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-2">
        <div className="relative">
          <SectionHeading eyebrow="The challenge" title={<>Thousands of Voices,<br />One <Marker>Clear Picture</Marker></>} />
          <Reveal delay={0.1}>
            <p className="mt-8 font-display text-lg font-bold">From Unstructured Comments to Insight</p>
            <p className="mt-2 max-w-lg text-muted">
              Modern consultations generate thousands of comments — multilingual, repetitive, emotionally diverse and
              scattered across topics. Reading them by hand is slow. ConsultSense AI adds an intelligent layer between
              public feedback and the people who act on it.
            </p>
            <p className="mt-3 max-w-lg text-muted">
              Instead of treating comments as simple text records, every submission is cleaned, classified and grouped
              with similar ideas. Analysts see the major themes, recurring concerns and practical suggestions at a
              glance — and can always drill down to the original words behind each insight.
            </p>
          </Reveal>
          <Reveal delay={0.2} className="mt-8 max-w-md">
            <CommentJourneyCard />
          </Reveal>
        </div>

        <Stagger className="grid gap-4 sm:grid-cols-2 lg:auto-rows-fr">
          {[
            [MessagesSquare, 'Large comment volumes', 'Difficult manual analysis'],
            [Layers, 'Mixed opinions', 'Many viewpoints in one comment'],
            [Languages, 'Multiple languages', 'English, Bengali & mixed text'],
            [Eye, 'Hidden concerns', 'Important issues get missed'],
            [GitCompareArrows, 'Repeated submissions', 'Near-duplicate feedback'],
            [HelpCircle, 'Limited explainability', 'AI results hard to trust'],
            [Clock, 'Slow turnaround', 'Weeks of reading before any action'],
            [Scale, 'Uneven attention', 'Loud voices drown out quiet ones'],
          ].map(([icon, t, d], i) => (
            <motion.div key={t} variants={item} className="card card-hover flex flex-col justify-center p-5">
              <IconBubble icon={icon} tone={TONES[i % TONES.length]} size="size-11" iconSize={20} />
              <p className="mt-3 font-display text-lg font-bold">{t}</p>
              <p className="text-sm text-muted">{d}</p>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

function About() {
  const blocks = [
    {
      icon: Gavel,
      title: 'Built for Public Consultation',
      text: 'Governments, institutions and organisations regularly ask the public for input on policies, plans and services. ConsultSense AI manages that whole journey — drafting a consultation, publishing it, collecting comments, closing it, analysing the feedback and publishing an official outcome — in one place.',
    },
    {
      icon: Languages,
      title: 'Multilingual by Design',
      text: 'People express themselves best in their own language. The platform detects English, Bengali and Bengali-English mixed text automatically and applies language-aware processing, so no voice is lost simply because of how it was written.',
    },
    {
      icon: Lightbulb,
      title: 'Explainable, Not a Black Box',
      text: 'Every prediction carries a confidence score, the model version that produced it and the key terms that influenced it. Reviewers can see why the AI reached a conclusion — and override it when it gets things wrong.',
    },
    {
      icon: ShieldCheck,
      title: 'Privacy & Trust First',
      text: 'Participants may comment anonymously, and public dashboards only ever show aggregated results. Original comments, AI analysis, human-reviewed classifications and official outcomes are always kept clearly distinct.',
    },
  ]
  return (
    <section className="mx-auto max-w-7xl px-4 py-24 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <SectionHeading eyebrow="About the platform" title={<>Why <span className="text-shine">ConsultSense AI</span>?</>} />
          <Reveal delay={0.1} className="mt-6 space-y-4 text-lg text-muted">
            <p>
              Public consultation is one of the oldest ideas in civic life — the agora where citizens gathered to
              debate the laws that governed them. Today that conversation happens online, and at a scale no team of
              people can read line by line.
            </p>
            <p>
              ConsultSense AI combines e-consultation, natural language processing, machine learning and analytics to
              help decision-makers listen properly. It does not replace human judgement; it gives people the time and
              the evidence to exercise it well.
            </p>
          </Reveal>
          <Reveal delay={0.2} className="mt-10 hidden max-w-sm lg:block">
            <QuickLinksCard className="-rotate-1" />
          </Reveal>
        </div>
        <Stagger className="grid gap-5 sm:grid-cols-2">
          {blocks.map((b, i) => (
            <motion.div key={b.title} variants={item} className="card card-hover p-6">
              <IconBubble icon={b.icon} tone={TONES[i]} size="size-11" iconSize={20} />
              <p className="mt-3 font-display text-xl font-bold">{b.title}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{b.text}</p>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

const FEATURES = [
  { icon: Smile, title: 'Sentiment & Aspects', text: 'Positive, negative, neutral or mixed — and sentiment toward cost, safety, access and more.' },
  { icon: Brain, title: 'Emotion Detection', text: 'Joy, anger, fear, frustration, satisfaction and disappointment signals.' },
  { icon: Gavel, title: 'Opinion Classification', text: 'Support, opposition, conditional support, complaint, request or question.' },
  { icon: Layers, title: 'Topic Intelligence', text: 'Discover main themes, subtopics and emerging issues automatically.' },
  { icon: Lightbulb, title: 'Concerns & Suggestions', text: 'Extract and group recurring concerns and actionable ideas.' },
  { icon: HelpCircle, title: 'Question Tracking', text: 'Detect questions, group duplicates and track what is unanswered.' },
  { icon: GitCompareArrows, title: 'Consensus Mapping', text: 'See where people agree, disagree, and which minority views exist.' },
  { icon: TrendingUp, title: 'Trends & Anomalies', text: 'Spot comment spikes, sudden topic shifts and duplicate bursts.' },
  { icon: ShieldCheck, title: 'Explainable & Reviewed', text: 'Confidence, key terms and model version — validated by humans.' },
]

function Features() {
  return (
    <section className="border-y border-line bg-peach-soft/80 py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="relative">
            <SectionHeading eyebrow="Core features" title={<>Intelligence for<br />Every <Marker>Comment</Marker></>} />
            <p className="mt-4 max-w-xl text-muted">
              A single comment can praise one part of a proposal, criticise another and ask a question at the same
              time. These analyses work together to capture all of it — not just whether a comment is “positive” or
              “negative”.
            </p>
          </div>
          <Reveal className="hidden w-72 shrink-0 md:block">
            <SignalsCard className="rotate-2" />
          </Reveal>
        </div>
        <Stagger className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon, title, text }, i) => (
            <motion.div key={title} variants={item} className="card card-hover flex gap-4 p-5">
              <IconBubble icon={icon} tone={TONES[i % TONES.length]} size="size-11" iconSize={20} />
              <div>
                <p className="font-display text-lg font-bold">{title}</p>
                <p className="mt-1 text-sm text-muted">{text}</p>
              </div>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

const VALUES = [
  { icon: Eye, title: 'Transparency', text: 'The public can see what was said, how it was analysed and what changed as a result.' },
  { icon: Languages, title: 'Inclusion', text: 'English, Bengali and mixed text are all first-class, so no voice is lost to language.' },
  { icon: Lightbulb, title: 'Explainability', text: 'Every AI result shows its confidence, model version and the words that shaped it.' },
  { icon: ShieldCheck, title: 'Privacy', text: 'Anonymous participation, minimal data and aggregate-only public reporting.' },
  { icon: UserCheck, title: 'Human judgement', text: 'AI assists; people decide. Uncertain results always go to a reviewer.' },
  { icon: Unlock, title: 'Openness', text: 'Built for civic tech, research and education — open to scrutiny and contribution.' },
]

function AboutUs() {
  return (
    <section id="about" className="mx-auto max-w-7xl scroll-mt-32 px-4 py-24 sm:px-6">
      <div className="grid items-start gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <SectionHeading eyebrow="About us" title={<>We help institutions<br />truly <Marker>hear</Marker> the public</>} />
          <Reveal delay={0.1} className="mt-6 max-w-2xl space-y-4 text-lg text-muted">
            <p>
              ConsultSense AI began with a simple question: when thousands of people take the time to comment on a
              public proposal, how can we make sure every one of them is actually heard?
            </p>
            <p>
              Public consultation is one of the oldest ideas in civic life. In the ancient agora, everyone in the
              square could hear every voice. Today that conversation happens online, at a scale no team can read line
              by line — full of mixed opinions, several languages and concerns that are easy to miss.
            </p>
            <p>
              Our answer combines modern AI with old-fashioned civic values — openness, inclusion and accountability.
              The technology does the heavy lifting of reading and organising feedback; reviewers validate the
              results, and institutions publish outcomes the public can check for themselves.
            </p>
          </Reveal>
        </div>

        <Stagger className="grid gap-5">
          <motion.div variants={item} className="card card-hover bg-gold p-7">
            <IconBubble icon={Target} tone="amber" size="size-12" iconSize={22} />
            <h3 className="mt-4 text-2xl font-extrabold">Our mission</h3>
            <p className="mt-2 text-white/80">
              To turn large volumes of unstructured public feedback into clear, trustworthy insight — so that
              decision-makers can respond to what people actually said, quickly and fairly.
            </p>
          </motion.div>
          <motion.div variants={item} className="card card-hover p-7">
            <IconBubble icon={Telescope} tone="purple" size="size-12" iconSize={22} />
            <h3 className="mt-4 text-2xl font-extrabold">Our vision</h3>
            <p className="mt-2 text-ink/75">
              A world where every public consultation is inclusive, explainable and accountable — where citizens can
              see exactly how their voice shaped the outcome.
            </p>
          </motion.div>
        </Stagger>
      </div>

      <Reveal className="mt-16">
        <h3 className="text-2xl font-extrabold">Our values</h3>
      </Reveal>
      <Stagger className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {VALUES.map(({ icon, title, text }, i) => (
          <motion.div key={title} variants={item} className="card card-hover flex gap-4 p-5">
            <IconBubble icon={icon} tone={TONES[i % TONES.length]} size="size-11" iconSize={20} />
            <div>
              <p className="font-display text-lg font-bold">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </div>
          </motion.div>
        ))}
      </Stagger>
    </section>
  )
}

const ROLES = [
  { icon: Users, title: 'Citizens', text: 'Participate in consultations and submit feedback in their own language.' },
  { icon: ShieldCheck, title: 'Moderators', text: 'Filter spam, toxicity and duplicate content before analysis.' },
  { icon: BarChart3, title: 'Analysts', text: 'Explore topics, trends and concerns across consultations.' },
  { icon: UserCheck, title: 'Reviewers', text: 'Validate and correct AI classifications in the review queue.' },
  { icon: Gavel, title: 'Consultation Managers', text: 'Create, publish and close consultations; publish outcomes.' },
  { icon: Eye, title: 'The Public', text: 'See aggregated insights and official outcomes transparently.' },
]

function Roles() {
  return (
    <section id="who-it-serves" className="mx-auto max-w-7xl scroll-mt-32 px-4 pb-24 sm:px-6">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div className="relative">
          <SectionHeading eyebrow="Who it serves" title={<>A Digital<br /><span className="text-shine">Agora</span> for All</>} subtitle="One shared space connecting everyone in the consultation lifecycle." />
          <Reveal delay={0.1}>
            <p className="mt-4 text-muted">
              Each role sees exactly what it needs: citizens get a simple place to speak, staff get powerful tools to
              moderate, analyse and review, and the public gets a transparent record of what was said and what
              changed as a result.
            </p>
          </Reveal>
          <Reveal delay={0.2} className="mt-10 hidden max-w-xs lg:block">
            <ReviewLoopCard className="rotate-1" />
          </Reveal>
        </div>
        <Stagger className="grid gap-4 sm:grid-cols-2">
          {ROLES.map(({ icon, title, text }, i) => (
            <motion.div key={title} variants={item} className="card card-hover flex gap-4 p-5">
              <IconBubble icon={icon} tone={TONES[i % TONES.length]} size="size-12" iconSize={22} />
              <div>
                <p className="font-display text-lg font-bold">{title}</p>
                <p className="text-sm text-muted">{text}</p>
              </div>
            </motion.div>
          ))}
        </Stagger>
      </div>
    </section>
  )
}

function CTA() {
  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <Reveal className="relative overflow-hidden rounded-3xl bg-gold p-8 shadow-lift sm:p-14">
        <div className="absolute top-1/2 right-10 hidden w-80 -translate-y-1/2 rotate-2 xl:block">
          <TakePartCard />
        </div>
        <div className="relative max-w-2xl">
          <h2 className="text-4xl font-extrabold sm:text-5xl">
            Your voice shapes tomorrow’s{' '}
            <RotatingWords words={['policy.', 'services.', 'streets.', 'schools.']} wordClassName="text-shine-light" />
          </h2>
          <p className="mt-4 text-lg text-white/80">Join an open consultation today, or explore what the public has already said.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/register" className="btn btn-ghost">Create a free account <ArrowRight size={18} /></Link>
            <Link to="/consultations" className="btn border-white/40 bg-transparent text-white hover:bg-white/10">
              View public outcomes
            </Link>
          </div>
        </div>
      </Reveal>
    </section>
  )
}

export default function Home() {
  return (
    <>
      <Hero />
      <Community />
      <HowItWorks />
      <Problem />
      <About />
      <Features />
      <AboutUs />
      <Roles />
      <CTA />
    </>
  )
}
