import { motion } from "framer-motion"
import { Link } from "@tanstack/react-router"
import { useQuery } from "convex/react"
import { api } from "../../../convex/_generated/api"

interface SpaceCardData {
  _id: string
  name: string
  type: string
  description: string
  currentOccupants: number
  maxOccupancy?: number
  theme: { primaryColor: string; ambiance: string }
  tags: string[]
}

function SpaceCard({ space, index }: { space: SpaceCardData; index: number }) {
  const maxOcc = space.maxOccupancy ?? 50
  const occupancyPct = Math.round((space.currentOccupants / maxOcc) * 100)
  const accentColor = space.theme.primaryColor

  return (
    <Link to="/spaces/$spaceId" params={{ spaceId: space._id }}>
      <motion.div
        className="glass glass-hover group relative flex flex-col overflow-hidden rounded-2xl"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5, delay: index * 0.1 }}
      >
        {/* Ambient glow top edge */}
        <div
          className="absolute top-0 right-0 left-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)` }}
        />

        {/* Ambient bg blob */}
        <div
          className="absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-[40px]"
          style={{ background: accentColor }}
        />

        <div className="relative flex flex-1 flex-col p-5">
          {/* Type badge + occupants */}
          <div className="mb-3 flex items-center justify-between">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
            >
              {space.type}
            </span>
            <div className="flex items-center gap-1.5">
              {/* Tiny avatar dots */}
              <div className="flex -space-x-1">
                {Array.from({ length: Math.min(space.currentOccupants, 5) }).map((_, i) => (
                  <div key={i} className="h-2 w-2 rounded-full border border-abyss-800" style={{ background: accentColor, opacity: 1 - i * 0.15 }} />
                ))}
              </div>
              <span className="font-mono text-xs text-text-muted">{space.currentOccupants}</span>
            </div>
          </div>

          {/* Name */}
          <h3 className="mb-1.5 font-display text-base font-semibold text-text-bright transition-colors group-hover:text-text-bright">
            {space.name}
          </h3>

          {/* Description */}
          <p className="mb-4 flex-1 text-xs leading-relaxed text-text-muted">
            {space.description}
          </p>

          {/* Occupancy bar */}
          <div className="mt-auto">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[10px] text-text-muted">{space.theme.ambiance}</span>
              <span className="font-mono text-[10px] text-text-muted">{occupancyPct}% full</span>
            </div>
            <div className="h-1 overflow-hidden rounded-full bg-abyss-700">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${occupancyPct}%`, background: `linear-gradient(90deg, ${accentColor}80, ${accentColor})` }}
              />
            </div>
          </div>
        </div>
      </motion.div>
    </Link>
  )
}

export function FeaturedSpaces() {
  const spaces = useQuery(api.spaces.list)

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(spaces ?? []).map((space, i) => (
          <SpaceCard key={space._id} space={space} index={i} />
        ))}
      </div>
    </section>
  )
}
