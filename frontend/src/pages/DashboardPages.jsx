// Secondary pages inside the dashboard layout.
import { Link, useOutletContext } from 'react-router-dom'
import { Bell, CircleUserRound, MessageSquareText, Settings as SettingsIcon, ArrowRight, Loader2 } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { Panel, ActivityList, ProfileSummary } from '../components/dashboard/Widgets'

function PageTitle({ children, sub }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl font-extrabold">{children}</h1>
      {sub && <p className="mt-1 text-muted">{sub}</p>}
    </div>
  )
}

function EmptyState({ icon: Icon, title, text, cta }) {
  return (
    <div className="card grid place-items-center px-6 py-16 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-tint-blue text-blue">
        <Icon size={28} />
      </span>
      <p className="mt-4 font-display text-lg font-bold">{title}</p>
      <p className="mt-1 max-w-md text-sm text-muted">{text}</p>
      {cta && (
        <Link to={cta.to} className="btn btn-dark mt-6 text-sm">
          {cta.label} <ArrowRight size={16} />
        </Link>
      )}
    </div>
  )
}

export function Notifications() {
  const { data, loading } = useOutletContext()
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Replies, analysis results and updates on consultations you follow.">Notifications</PageTitle>
      <Panel icon={Bell} title="All activity">
        {loading || !data ? (
          <div className="grid place-items-center py-16"><Loader2 className="animate-spin" /></div>
        ) : (
          <ActivityList items={data.activity} />
        )}
      </Panel>
    </div>
  )
}

export function Profile() {
  const { user } = useAuth()
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="How you appear when you comment without staying anonymous.">Your Profile</PageTitle>
      <Panel icon={CircleUserRound} title="Account">
        <ProfileSummary user={user} />
      </Panel>
    </div>
  )
}

export function MyFeedback() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Every comment you have submitted, and how it was analysed.">My Feedback</PageTitle>
      <EmptyState
        icon={MessageSquareText}
        title="Your feedback history is coming soon"
        text="Once the platform API is connected, your submitted comments and their review status will be listed here."
        cta={{ to: '/consultations', label: 'Browse consultations' }}
      />
    </div>
  )
}

export function Settings() {
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle sub="Language, notifications and privacy preferences.">Settings</PageTitle>
      <EmptyState
        icon={SettingsIcon}
        title="Settings are coming soon"
        text="You will be able to choose your language, notification emails and default anonymity here."
      />
    </div>
  )
}
