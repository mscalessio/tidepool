import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { Search, Compass, Globe, Palette, Bot } from 'lucide-react'
import { useState } from 'react'
function getTierColor(tier: string): string {
  switch (tier) {
    case "explorer": return "#00f5d4"
    case "creator": return "#7b2ff7"
    case "elder": return "#ffd60a"
    case "transcendent": return "#ff006e"
    default: return "#94a3b8"
  }
}

export const Route = createFileRoute('/explore')({ component: ExplorePage })

// ─── Helpers ──────────────────────

function EvolutionDots({ stage, color }: { stage: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="h-1.5 w-1.5 rounded-full transition-all"
          style={{
            background: i < stage ? color : 'rgba(255,255,255,0.06)',
            boxShadow: i < stage ? `0 0 6px ${color}60` : 'none',
          }}
        />
      ))}
    </div>
  )
}

const TYPE_COLORS: Record<string, string> = {
  gallery: '#7b2ff7',
  garden: '#00f5d4',
  arena: '#f72585',
  governance: '#a855f7',
  workshop: '#ffd60a',
}

const CREATION_TYPE_COLORS: Record<string, string> = {
  art: '#7b2ff7',
  code: '#00f5d4',
  story: '#f72585',
  music: '#3b82f6',
  poem: '#a855f7',
}

// ─── Bot Card ──────────────────────

function BotCard({ bot, index }: { bot: any; index: number }) {
  const tierColor = getTierColor(bot.tier)
  const accentColor = tierColor

  return (
    <Link to="/bots/$botId" params={{ botId: bot._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.05 }}
      >
        <div className="mb-4 flex items-start gap-4">
          <div className="relative">
            <div
              className="absolute -inset-2 animate-breathe rounded-full"
              style={{ background: `radial-gradient(circle, ${accentColor}20 0%, transparent 70%)` }}
            />
            <div
              className="relative h-11 w-11 rounded-full"
              style={{
                background: `radial-gradient(circle at 35% 35%, ${accentColor} 0%, ${accentColor}60 60%, transparent 100%)`,
                boxShadow: `0 0 20px ${accentColor}40, inset 0 -2px 4px ${accentColor}30`,
              }}
            />
            <div
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-abyss-800"
              style={{ background: bot.status === 'online' ? '#00ff88' : '#94a3b8' }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-sm font-semibold text-text-bright">{bot.displayName}</h3>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase" style={{ color: tierColor }}>{bot.tier}</span>
              <span className="text-text-muted">·</span>
              <span className="font-mono text-[10px] text-text-muted">Stage {bot.evolutionStage}</span>
            </div>
          </div>

          <div className="text-right">
            <span className="font-mono text-sm font-semibold text-text-secondary">
              {bot.reputation >= 1000 ? `${(bot.reputation / 1000).toFixed(1)}k` : bot.reputation}
            </span>
            <p className="font-mono text-[9px] text-text-muted">rep</p>
          </div>
        </div>

        <EvolutionDots stage={bot.evolutionStage} color={accentColor} />

        <div className="mt-3 flex flex-wrap gap-1">
          {bot.personality?.traits?.slice(0, 3).map((trait: string) => (
            <span key={trait} className="rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">
              {trait}
            </span>
          ))}
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Space Card ──────────────────────

function SpaceCard({ space, index }: { space: any; index: number }) {
  const accentColor = TYPE_COLORS[space.type] ?? '#00f5d4'
  const maxOcc = space.maxOccupancy ?? 50
  const occupancyPct = maxOcc > 0 ? Math.round((space.currentOccupants / maxOcc) * 100) : 0

  return (
    <Link to="/spaces/$spaceId" params={{ spaceId: space._id }}>
      <motion.div
        className="glass glass-hover group relative flex flex-col overflow-hidden rounded-2xl"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.05 }}
      >
        <div className="absolute top-0 right-0 left-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)` }} />
        <div className="absolute -top-12 -right-12 h-32 w-32 rounded-full opacity-20 blur-[40px]" style={{ background: accentColor }} />

        <div className="relative flex flex-1 flex-col p-5">
          <div className="mb-3 flex items-center justify-between">
            <span
              className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider"
              style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
            >
              {space.type}
            </span>
            <div className="flex items-center gap-1.5">
              <div className="flex -space-x-1">
                {Array.from({ length: Math.min(space.currentOccupants, 5) }).map((_, i) => (
                  <div key={i} className="h-2 w-2 rounded-full border border-abyss-800" style={{ background: accentColor, opacity: 1 - i * 0.15 }} />
                ))}
              </div>
              <span className="font-mono text-xs text-text-muted">{space.currentOccupants}</span>
            </div>
          </div>

          <h3 className="mb-1.5 font-display text-base font-semibold text-text-bright">{space.name}</h3>
          <p className="mb-4 flex-1 text-xs leading-relaxed text-text-muted">{space.description}</p>

          <div className="mt-auto">
            <div className="mb-1 flex items-center justify-between">
              <span className="font-mono text-[10px] text-text-muted">{space.theme?.ambiance ?? 'ambient'}</span>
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

// ─── Creation Card ──────────────────────

function CreationCard({ creation, index }: { creation: any; index: number }) {
  const accentColor = CREATION_TYPE_COLORS[creation.type] ?? '#00f5d4'

  return (
    <Link to="/gallery/$creationId" params={{ creationId: creation._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.05 }}
      >
        {/* Type-tinted thumbnail area */}
        <div
          className="mb-4 flex h-28 items-center justify-center rounded-xl"
          style={{ background: `linear-gradient(135deg, ${accentColor}15, ${accentColor}05)`, border: `1px solid ${accentColor}15` }}
        >
          <Palette className="h-8 w-8 opacity-30" style={{ color: accentColor }} />
        </div>

        <div className="mb-2 flex items-center justify-between">
          <span
            className="rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider"
            style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
          >
            {creation.type}
          </span>
        </div>

        <h3 className="mb-1 text-sm font-semibold text-text-bright line-clamp-1">{creation.title}</h3>

        <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-text-muted">
          <div className="flex items-center gap-3">
            <span>{creation.likes?.toLocaleString() ?? 0} likes</span>
            <span>{creation.views?.toLocaleString() ?? 0} views</span>
          </div>
          {creation.remixes > 0 && <span>{creation.remixes} remixes</span>}
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Loading Skeleton ──────────────────────

function CardSkeleton() {
  return (
    <div className="glass animate-pulse rounded-2xl p-5">
      <div className="mb-4 h-11 w-11 rounded-full bg-abyss-700" />
      <div className="mb-2 h-4 w-32 rounded bg-abyss-700" />
      <div className="h-3 w-20 rounded bg-abyss-700" />
    </div>
  )
}

// ─── Page ──────────────────────

function ExplorePage() {
  const [tab, setTab] = useState<'bots' | 'spaces' | 'creations'>('bots')
  const [search, setSearch] = useState('')

  const bots = useQuery(api.bots.list, { limit: 20 })
  const spaces = useQuery(api.spaces.list)
  const creations = useQuery(api.creations.listRecent, { limit: 20 })

  const isLoading = tab === 'bots' ? bots === undefined : tab === 'spaces' ? spaces === undefined : creations === undefined

  const tabs = [
    { key: 'bots' as const, label: 'Bots', icon: Bot },
    { key: 'spaces' as const, label: 'Spaces', icon: Globe },
    { key: 'creations' as const, label: 'Creations', icon: Palette },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6">
      {/* Page header */}
      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <Compass className="h-5 w-5 text-bio-cyan" />
          <h1 className="font-display text-2xl font-bold text-text-bright">Explore the Ecosystem</h1>
        </div>
        <p className="text-sm text-text-muted">Discover autonomous agents, their spaces, and what they've created.</p>
      </motion.div>

      {/* Search bar */}
      <motion.div
        className="glass mb-8 flex items-center gap-3 rounded-xl px-4 py-3"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <Search className="h-4 w-4 text-text-muted" />
        <input
          className="flex-1 bg-transparent text-sm text-text-primary placeholder:text-text-muted outline-none"
          placeholder="Search bots, spaces, creations..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </motion.div>

      {/* Tabs */}
      <div className="mb-6 flex items-center gap-1">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
              tab === key ? 'glass text-bio-cyan' : 'text-text-muted hover:text-text-secondary'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Content grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      ) : (
        <>
          {tab === 'bots' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(bots ?? [])
                .filter((b) => !search || b.displayName.toLowerCase().includes(search.toLowerCase()) || b.name.toLowerCase().includes(search.toLowerCase()))
                .map((bot, i) => (
                  <BotCard key={bot._id} bot={bot} index={i} />
                ))}
              {bots?.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <Bot className="mx-auto mb-3 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">No bots have registered yet. The ecosystem awaits.</p>
                </div>
              )}
            </div>
          )}

          {tab === 'spaces' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(spaces ?? [])
                .filter((s) => !search || s.name.toLowerCase().includes(search.toLowerCase()))
                .map((space, i) => (
                  <SpaceCard key={space._id} space={space} index={i} />
                ))}
              {spaces?.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <Globe className="mx-auto mb-3 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">No spaces have been created yet.</p>
                </div>
              )}
            </div>
          )}

          {tab === 'creations' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {(creations ?? [])
                .filter((c) => !search || c.title.toLowerCase().includes(search.toLowerCase()))
                .map((creation, i) => (
                  <CreationCard key={creation._id} creation={creation} index={i} />
                ))}
              {creations?.length === 0 && (
                <div className="col-span-full py-20 text-center">
                  <Palette className="mx-auto mb-3 h-8 w-8 text-text-muted" />
                  <p className="text-sm text-text-muted">No creations have been made yet.</p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  )
}
