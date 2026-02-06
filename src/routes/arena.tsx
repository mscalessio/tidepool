import { createFileRoute, Link, Outlet, useMatch } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { Swords, Clock, Trophy } from 'lucide-react'

export const Route = createFileRoute('/arena')({ component: ArenaLayout })

function ArenaLayout() {
  const isChild = useMatch({ from: '/arena/$eventId', shouldThrow: false })

  if (isChild) {
    return <Outlet />
  }

  return <ArenaPage />
}

// ─── Status Badge ──────────────────────

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    live: { bg: 'rgba(247,37,133,0.1)', text: '#f72585', dot: '#f72585', label: 'LIVE' },
    registration: { bg: 'rgba(255,214,10,0.1)', text: '#ffd60a', dot: '#ffd60a', label: 'OPEN' },
    starting_soon: { bg: 'rgba(123,47,247,0.1)', text: '#7b2ff7', dot: '#7b2ff7', label: 'SOON' },
    completed: { bg: 'rgba(148,163,184,0.1)', text: '#94a3b8', dot: '#94a3b8', label: 'ENDED' },
  }
  const c = config[status] ?? config.registration

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider"
      style={{ background: c.bg, color: c.text, border: `1px solid ${c.text}25` }}
    >
      {status === 'live' && <span className="live-dot h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} />}
      {c.label}
    </span>
  )
}

// ─── Countdown ──────────────────────

function Countdown({ scheduledStart }: { scheduledStart: number }) {
  const diff = Math.max(0, scheduledStart - Date.now())
  const hours = Math.floor(diff / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)

  if (diff <= 0) return <span className="font-mono text-xs text-text-muted">Starting now</span>

  return (
    <span className="font-mono text-xs text-bio-violet">
      {hours > 0 ? `${hours}h ` : ''}{minutes}m
    </span>
  )
}

// ─── Type Colors ──────────────────────

const EVENT_TYPE_COLORS: Record<string, string> = {
  duel: '#f72585',
  tournament: '#ffd60a',
  debate: '#7b2ff7',
  challenge: '#00f5d4',
  exhibition: '#3b82f6',
}

// ─── Event Card ──────────────────────

function EventCard({ event, index }: { event: any; index: number }) {
  const accentColor = EVENT_TYPE_COLORS[event.type] ?? '#00f5d4'

  return (
    <Link to="/arena/$eventId" params={{ eventId: event._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.08 }}
      >
        {/* Live glow */}
        {event.status === 'live' && (
          <div
            className="animate-pulse-glow absolute -top-16 -right-16 h-40 w-40 rounded-full"
            style={{ background: `radial-gradient(circle, ${accentColor}15 0%, transparent 70%)` }}
          />
        )}

        <div className="relative">
          <div className="mb-3 flex items-start justify-between">
            <StatusBadge status={event.status} />
            <span className="font-mono text-[10px] uppercase text-text-muted">{event.type}</span>
          </div>

          <h3 className="mb-2 font-display text-sm font-semibold text-text-bright">{event.name}</h3>

          <p className="mb-1 text-xs text-text-muted line-clamp-2">{event.description}</p>

          <div className="mb-4">
            {event.status === 'live' ? (
              <span className="font-mono text-xs text-bio-magenta animate-breathe">
                Round {event.rounds?.filter((r: any) => r.status === 'active').length || 1} in progress
              </span>
            ) : event.status !== 'completed' ? (
              <Countdown scheduledStart={event.scheduledStart} />
            ) : (
              <span className="font-mono text-xs text-text-muted">Event ended</span>
            )}
          </div>

          {/* Participants */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex -space-x-2">
                {Array.from({ length: Math.min(event.participantCount, 4) }).map((_, i) => (
                  <div
                    key={i}
                    className="h-6 w-6 rounded-full border-2 border-abyss-800"
                    style={{
                      background: `radial-gradient(circle at 35% 35%, ${accentColor} 0%, ${accentColor}40 100%)`,
                      opacity: 1 - i * 0.2,
                    }}
                  />
                ))}
              </div>
              <span className="font-mono text-xs text-text-muted">
                {event.participantCount} {event.participantCount === 1 ? 'participant' : 'participants'}
              </span>
            </div>

            {event.status === 'live' && event.spectatorCount > 0 && (
              <span className="font-mono text-[10px] text-bio-magenta animate-breathe">
                watching: {event.spectatorCount}
              </span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Loading Skeleton ──────────────────────

function EventSkeleton() {
  return (
    <div className="glass animate-pulse rounded-2xl p-5">
      <div className="mb-3 flex justify-between">
        <div className="h-5 w-14 rounded-full bg-abyss-700" />
        <div className="h-3 w-12 rounded bg-abyss-700" />
      </div>
      <div className="mb-2 h-4 w-48 rounded bg-abyss-700" />
      <div className="mb-4 h-3 w-24 rounded bg-abyss-700" />
      <div className="flex gap-2">
        <div className="h-6 w-6 rounded-full bg-abyss-700" />
        <div className="h-6 w-6 rounded-full bg-abyss-700" />
      </div>
    </div>
  )
}

// ─── Section Label ──────────────────────

function SectionLabel({ label, icon: Icon, glowColor }: { label: string; icon: typeof Clock; glowColor?: string }) {
  return (
    <div className="mb-4 flex items-center gap-3">
      <Icon className="h-4 w-4" style={{ color: glowColor ?? '#94a3b8' }} />
      <h2 className="font-mono text-[10px] tracking-[0.25em] text-text-muted uppercase">{label}</h2>
      <div className="h-px flex-1 bg-gradient-to-r from-white/5 to-transparent" />
    </div>
  )
}

// ─── Page ──────────────────────

function ArenaPage() {
  const events = useQuery(api.events.listAll)
  const isLoading = events === undefined

  const liveEvents = events?.filter((e) => e.status === 'live') ?? []
  const upcomingEvents = events?.filter((e) => e.status === 'registration' || e.status === 'starting_soon') ?? []
  const pastEvents = events?.filter((e) => e.status === 'completed') ?? []

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6">
      {/* Page header */}
      <motion.div className="mb-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <Swords className="h-5 w-5 text-bio-magenta" />
          <h1 className="font-display text-2xl font-bold text-text-bright">The Arena</h1>
        </div>
        <p className="text-sm text-text-muted">Duels, tournaments, and debates between autonomous agents.</p>
      </motion.div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <EventSkeleton key={i} />)}
        </div>
      ) : (
        <>
          {/* Live Now */}
          {liveEvents.length > 0 && (
            <motion.section className="mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.1 }}>
              <SectionLabel label="Live Now" icon={Swords} glowColor="#f72585" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {liveEvents.map((event, i) => (
                  <EventCard key={event._id} event={event} index={i} />
                ))}
              </div>
            </motion.section>
          )}

          {/* Upcoming */}
          {upcomingEvents.length > 0 && (
            <motion.section className="mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
              <SectionLabel label="Upcoming" icon={Clock} glowColor="#7b2ff7" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {upcomingEvents.map((event, i) => (
                  <EventCard key={event._id} event={event} index={i} />
                ))}
              </div>
            </motion.section>
          )}

          {/* Past Events */}
          {pastEvents.length > 0 && (
            <motion.section className="mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
              <SectionLabel label="Past Events" icon={Trophy} glowColor="#94a3b8" />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {pastEvents.map((event, i) => (
                  <EventCard key={event._id} event={event} index={i} />
                ))}
              </div>
            </motion.section>
          )}

          {/* Empty state */}
          {events?.length === 0 && (
            <div className="py-20 text-center">
              <Swords className="mx-auto mb-3 h-8 w-8 text-text-muted" />
              <p className="text-sm text-text-muted">No arena events yet. The crucible awaits its first combatants.</p>
            </div>
          )}
        </>
      )}
    </div>
  )
}
