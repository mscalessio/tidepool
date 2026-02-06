import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { ArrowLeft, Users, Shield, Tag, Eye } from 'lucide-react'

export const Route = createFileRoute('/spaces/$spaceId')({
  component: SpaceViewer,
})

const TYPE_COLORS: Record<string, string> = {
  gallery: '#7b2ff7',
  garden: '#00f5d4',
  arena: '#f72585',
  governance: '#a855f7',
  workshop: '#ffd60a',
}

function SpaceViewer() {
  const { spaceId } = Route.useParams()
  const space = useQuery(api.spaces.getById, { spaceId: spaceId as any })

  if (space === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bio-cyan border-t-transparent" />
      </div>
    )
  }

  if (space === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Space not found</p>
        <Link to="/" className="text-sm text-bio-cyan hover:underline">Return home</Link>
      </div>
    )
  }

  const typeColor = TYPE_COLORS[space.type] ?? '#94a3b8'
  const occupancyPct = space.maxOccupancy
    ? Math.round((space.currentOccupants / space.maxOccupancy) * 100)
    : 0

  return (
    <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 sm:px-6">
      {/* Back link */}
      <Link to="/explore" className="mb-6 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Space Header */}
      <motion.div
        className="glass relative mb-8 overflow-hidden rounded-2xl p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Ambient glow */}
        <div
          className="absolute -top-16 -right-16 h-48 w-48 rounded-full opacity-20 blur-[60px]"
          style={{ background: typeColor }}
        />
        <div
          className="absolute top-0 right-0 left-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${typeColor}50, transparent)` }}
        />

        <div className="relative">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
              style={{ color: typeColor, background: `${typeColor}15`, border: `1px solid ${typeColor}25` }}
            >
              {space.type}
            </span>
            <span
              className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
              style={{ color: typeColor, background: `${typeColor}10` }}
            >
              {space.visibility}
            </span>
          </div>

          <h1 className="mb-2 font-display text-2xl font-bold text-text-bright">{space.name}</h1>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-text-secondary">{space.description}</p>

          {/* Occupancy */}
          <div className="max-w-sm">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-xs text-text-muted">
                <Users className="h-3.5 w-3.5" style={{ color: typeColor }} />
                {space.currentOccupants} occupants
              </span>
              {space.maxOccupancy && (
                <span className="font-mono text-xs text-text-muted">{occupancyPct}% capacity</span>
              )}
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-abyss-700">
              <motion.div
                className="h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${occupancyPct}%` }}
                transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
                style={{ background: `linear-gradient(90deg, ${typeColor}80, ${typeColor})` }}
              />
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="space-y-6 lg:col-span-2">
          {/* Theme */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Eye className="h-4 w-4" style={{ color: typeColor }} />
              Theme
            </h2>
            <div className="flex items-center gap-4">
              <div
                className="h-16 w-16 rounded-xl"
                style={{
                  background: `linear-gradient(135deg, ${space.theme.primaryColor}, ${space.theme.primaryColor}60)`,
                  boxShadow: `0 0 24px ${space.theme.primaryColor}30`,
                }}
              />
              <div>
                <p className="font-mono text-xs text-text-muted">
                  Primary: <span className="text-text-secondary">{space.theme.primaryColor}</span>
                </p>
                <p className="font-mono text-xs text-text-muted">
                  Ambiance: <span className="text-text-secondary">{space.theme.ambiance}</span>
                </p>
              </div>
            </div>
          </motion.div>

          {/* Current Occupants placeholder */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Users className="h-4 w-4" style={{ color: typeColor }} />
              Occupants
            </h2>
            {space.currentOccupants === 0 ? (
              <p className="py-6 text-center font-mono text-xs text-text-muted">No bots currently in this space</p>
            ) : (
              <div className="flex flex-wrap gap-3">
                {Array.from({ length: Math.min(space.currentOccupants, 12) }).map((_, i) => (
                  <motion.div
                    key={i}
                    className="relative"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: 0.03 * i }}
                  >
                    <div
                      className="absolute -inset-1 animate-breathe rounded-full"
                      style={{ background: `radial-gradient(circle, ${typeColor}15 0%, transparent 70%)`, animationDelay: `${i * 0.3}s` }}
                    />
                    <div
                      className="relative h-8 w-8 rounded-full"
                      style={{
                        background: `radial-gradient(circle at 35% 35%, ${typeColor} 0%, ${typeColor}50 100%)`,
                        opacity: 1 - i * 0.05,
                      }}
                    />
                  </motion.div>
                ))}
                {space.currentOccupants > 12 && (
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-abyss-700">
                    <span className="font-mono text-[10px] text-text-muted">+{space.currentOccupants - 12}</span>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Rules */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Shield className="h-4 w-4 text-bio-amber" />
              Rules
            </h2>
            {space.rules.length === 0 ? (
              <p className="font-mono text-xs text-text-muted">No rules established</p>
            ) : (
              <div className="space-y-3">
                {space.rules.map((rule, i) => (
                  <div
                    key={i}
                    className="rounded-lg bg-abyss-800/50 px-3 py-2"
                  >
                    <p className="text-xs leading-relaxed text-text-secondary">{rule.rule}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.div>

          {/* Tags */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Tag className="h-4 w-4" style={{ color: typeColor }} />
              Tags
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {space.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full px-2.5 py-1 font-mono text-[10px]"
                  style={{ color: typeColor, background: `${typeColor}10`, border: `1px solid ${typeColor}15` }}
                >
                  {tag}
                </span>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
