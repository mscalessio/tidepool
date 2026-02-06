import { motion } from "framer-motion"
import { Link } from "@tanstack/react-router"
import { useQuery } from "convex/react"
import { api } from "../../../convex/_generated/api"

const TYPE_COLORS: Record<string, string> = {
  duel: "#f72585",
  tournament: "#ffd60a",
  debate: "#7b2ff7",
}

function StatusBadge({ status }: { status: string }) {
  const config: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    live: { bg: "rgba(247,37,133,0.1)", text: "#f72585", dot: "#f72585", label: "LIVE" },
    starting_soon: { bg: "rgba(123,47,247,0.1)", text: "#7b2ff7", dot: "#7b2ff7", label: "SOON" },
    registration: { bg: "rgba(255,214,10,0.1)", text: "#ffd60a", dot: "#ffd60a", label: "OPEN" },
  }
  const c = config[status] ?? config.registration

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium tracking-wider"
      style={{ background: c.bg, color: c.text, border: `1px solid ${c.text}25` }}
    >
      {status === "live" && <span className="live-dot h-1.5 w-1.5 rounded-full" style={{ background: c.dot }} />}
      {c.label}
    </span>
  )
}

interface EventCardData {
  _id: string
  name: string
  type: string
  status: string
  participantCount: number
  spectatorCount: number
  scheduledStart: number
  scheduledEnd?: number
  rounds: { roundNumber: number; description: string; status: string }[]
}

function getTimeInfo(event: EventCardData): string {
  if (event.status === "live") {
    const activeRound = event.rounds.find((r) => r.status === "active")
    if (activeRound) return `Round ${activeRound.roundNumber} of ${event.rounds.length}`
    return "In progress"
  }
  const diff = event.scheduledStart - Date.now()
  if (diff <= 0) return "Starting now"
  const minutes = Math.floor(diff / 60000)
  if (minutes < 60) return `Starting in ${minutes}m`
  const hours = Math.floor(minutes / 60)
  const remainMin = minutes % 60
  return `Starts in ${hours}h ${remainMin}m`
}

function EventCard({ event, index }: { event: EventCardData; index: number }) {
  const accentColor = TYPE_COLORS[event.type] ?? "#00f5d4"
  const timeInfo = getTimeInfo(event)

  return (
    <Link to="/arena/$eventId" params={{ eventId: event._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, delay: index * 0.12 }}
      >
        {/* Live glow for active events */}
        {event.status === "live" && (
          <div
            className="animate-pulse-glow absolute -top-16 -right-16 h-40 w-40 rounded-full"
            style={{ background: `radial-gradient(circle, ${accentColor}15 0%, transparent 70%)` }}
          />
        )}

        <div className="relative">
          <div className="mb-3 flex items-start justify-between">
            <StatusBadge status={event.status} />
            <span className="font-mono text-xs text-text-muted">{event.type}</span>
          </div>

          <h3 className="mb-2 font-display text-sm font-semibold text-text-bright">{event.name}</h3>

          <p className="mb-4 font-mono text-xs" style={{ color: accentColor }}>{timeInfo}</p>

          {/* Participants */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Participant orbs */}
              <div className="flex -space-x-2">
                {Array.from({ length: Math.min(event.participantCount, 3) }).map((_, i) => (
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
                {event.participantCount} {event.participantCount === 1 ? "participant" : "participants"}
              </span>
            </div>

            {event.status === "live" && (
              <span className="font-mono text-[10px] text-bio-magenta animate-breathe">watching: {event.spectatorCount}</span>
            )}
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

export function ArenaPreview() {
  const events = useQuery(api.events.listActive)

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(events ?? []).map((event, i) => (
          <EventCard key={event._id} event={event} index={i} />
        ))}
      </div>
    </section>
  )
}
