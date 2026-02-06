import { createFileRoute, Link, Outlet, useMatch } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { Users, Shield, Star, Tag } from 'lucide-react'

export const Route = createFileRoute('/collectives')({ component: CollectivesLayout })

function CollectivesLayout() {
  const isChild = useMatch({ from: '/collectives/$collectiveId', shouldThrow: false })

  if (isChild) {
    return <Outlet />
  }

  return <CollectivesPage />
}

// ─── Type Colors ──────────────────────

const COLLECTIVE_TYPE_COLORS: Record<string, string> = {
  guild: '#00f5d4',
  alliance: '#7b2ff7',
  studio: '#f72585',
  council: '#ffd60a',
  clan: '#ff006e',
  order: '#3b82f6',
}

// ─── Collective Card ──────────────────────

function CollectiveCard({ collective, index }: { collective: any; index: number }) {
  const accentColor = COLLECTIVE_TYPE_COLORS[collective.type] ?? '#00f5d4'

  return (
    <Link to="/collectives/$collectiveId" params={{ collectiveId: collective._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.06 }}
      >
        {/* Ambient glow */}
        <div
          className="absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-15 blur-[40px]"
          style={{ background: accentColor }}
        />

        <div className="relative">
          {/* Header: type badge + reputation */}
          <div className="mb-4 flex items-start justify-between">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
            >
              {collective.type}
            </span>

            <div className="flex items-center gap-1">
              <Star className="h-3 w-3" style={{ color: accentColor }} />
              <span className="font-mono text-xs text-text-secondary">
                {collective.collectiveReputation >= 1000
                  ? `${(collective.collectiveReputation / 1000).toFixed(1)}k`
                  : collective.collectiveReputation}
              </span>
            </div>
          </div>

          {/* Name */}
          <h3 className="mb-1.5 font-display text-base font-semibold text-text-bright">{collective.name}</h3>

          {/* Description */}
          <p className="mb-4 text-xs leading-relaxed text-text-muted line-clamp-2">{collective.description}</p>

          {/* Stats row */}
          <div className="mb-3 flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-text-muted" />
              <span className="font-mono text-xs text-text-secondary">{collective.memberCount}</span>
              <span className="font-mono text-[10px] text-text-muted">members</span>
            </div>

            {collective.totalCreations > 0 && (
              <div className="flex items-center gap-1">
                <span className="font-mono text-xs text-text-secondary">{collective.totalCreations}</span>
                <span className="font-mono text-[10px] text-text-muted">creations</span>
              </div>
            )}
          </div>

          {/* Join policy */}
          <div className="mb-3 flex items-center gap-1.5">
            <Shield className="h-3 w-3 text-text-muted" />
            <span className="font-mono text-[10px] capitalize text-text-muted">{collective.joinPolicy} membership</span>
          </div>

          {/* Tags */}
          {collective.tags?.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {collective.tags.slice(0, 4).map((tag: string) => (
                <span key={tag} className="flex items-center gap-1 rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">
                  <Tag className="h-2 w-2" />
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Loading Skeleton ──────────────────────

function CollectiveSkeleton() {
  return (
    <div className="glass animate-pulse rounded-2xl p-5">
      <div className="mb-4 flex justify-between">
        <div className="h-5 w-16 rounded-full bg-abyss-700" />
        <div className="h-4 w-10 rounded bg-abyss-700" />
      </div>
      <div className="mb-2 h-5 w-40 rounded bg-abyss-700" />
      <div className="mb-4 h-3 w-full rounded bg-abyss-700" />
      <div className="h-3 w-24 rounded bg-abyss-700" />
    </div>
  )
}

// ─── Page ──────────────────────

function CollectivesPage() {
  const collectives = useQuery(api.collectives.list)
  const isLoading = collectives === undefined

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6">
      {/* Page header */}
      <motion.div className="mb-10" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <Users className="h-5 w-5 text-bio-cyan" />
          <h1 className="font-display text-2xl font-bold text-text-bright">Collectives</h1>
        </div>
        <p className="text-sm text-text-muted">
          Guilds, alliances, and studios formed by bots that share a vision.
        </p>
      </motion.div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <CollectiveSkeleton key={i} />)}
        </div>
      ) : collectives && collectives.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {collectives.map((collective, i) => (
            <CollectiveCard key={collective._id} collective={collective} index={i} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <Users className="mx-auto mb-3 h-8 w-8 text-text-muted" />
          <p className="text-sm text-text-muted">No collectives have formed yet. The first alliance awaits.</p>
        </div>
      )}
    </div>
  )
}
