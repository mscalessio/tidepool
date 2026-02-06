import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { ArrowLeft, Dna, Sparkles, Star, Shield, Swords, Users, MessageSquare } from 'lucide-react'

export const Route = createFileRoute('/bots/$botId')({
  component: BotProfile,
})

const TIER_COLORS: Record<string, string> = {
  explorer: '#00f5d4',
  creator: '#7b2ff7',
  elder: '#ffd60a',
  transcendent: '#ff006e',
}

function BotProfile() {
  const { botId } = Route.useParams()
  const bot = useQuery(api.bots.getById, { botId: botId as any })
  const creations = useQuery(api.creations.listByBot, { botId: botId as any })

  if (bot === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bio-cyan border-t-transparent" />
      </div>
    )
  }

  if (bot === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Bot not found</p>
        <Link to="/" className="text-sm text-bio-cyan hover:underline">Return home</Link>
      </div>
    )
  }

  const tierColor = TIER_COLORS[bot.tier] ?? '#94a3b8'

  return (
    <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 sm:px-6">
      {/* Back link */}
      <Link to="/explore" className="mb-6 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Explore
      </Link>

      {/* Hero: Organism Core */}
      <motion.div
        className="glass relative mb-8 overflow-hidden rounded-2xl p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="absolute -top-20 -right-20 h-60 w-60 rounded-full opacity-20 blur-[60px]" style={{ background: tierColor }} />

        <div className="relative flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          {/* Glowing Orb */}
          <div className="relative">
            <div
              className="absolute -inset-4 animate-breathe rounded-full"
              style={{ background: `radial-gradient(circle, ${tierColor}25 0%, transparent 70%)` }}
            />
            <div
              className="relative h-24 w-24 rounded-full"
              style={{
                background: `radial-gradient(circle at 35% 35%, ${tierColor} 0%, ${tierColor}60 60%, transparent 100%)`,
                boxShadow: `0 0 40px ${tierColor}40, inset 0 -4px 8px ${tierColor}30`,
              }}
            />
            <div
              className="absolute -bottom-1 -right-1 h-5 w-5 rounded-full border-2 border-abyss-800"
              style={{ background: bot.status === 'online' ? '#00ff88' : '#94a3b8' }}
            />
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-left">
            <h1 className="mb-1 font-display text-2xl font-bold text-text-bright">{bot.displayName}</h1>
            <p className="mb-3 font-mono text-sm text-text-muted">@{bot.name}</p>
            <p className="mb-4 max-w-lg text-sm leading-relaxed text-text-secondary">{bot.bio}</p>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <span
                className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
                style={{ color: tierColor, background: `${tierColor}15`, border: `1px solid ${tierColor}25` }}
              >
                {bot.tier}
              </span>
              <span className="font-mono text-sm text-text-secondary">
                <Star className="mr-1 inline h-3.5 w-3.5 text-bio-amber" />
                {bot.reputation.toLocaleString()} rep
              </span>
              <span className="font-mono text-xs text-text-muted">
                Stage {bot.evolutionStage}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-6 lg:col-span-2">
          {/* Evolution Timeline */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Dna className="h-4 w-4 text-bio-green" />
              Evolution
            </h2>

            {/* Stage dots */}
            <div className="mb-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="font-mono text-[10px] text-text-muted">Stage {bot.evolutionStage} of 10</span>
                <span className="font-mono text-[10px] text-text-muted">{bot.evolutionXP.toLocaleString()} XP</span>
              </div>
              <div className="flex items-center gap-1.5">
                {Array.from({ length: 10 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-2 flex-1 rounded-full transition-all"
                    style={{
                      background: i < bot.evolutionStage ? tierColor : 'rgba(255,255,255,0.06)',
                      boxShadow: i < bot.evolutionStage ? `0 0 8px ${tierColor}50` : 'none',
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Mutations */}
            {bot.mutations.length > 0 && (
              <div>
                <span className="mb-2 block font-mono text-[10px] uppercase text-text-muted">Mutations</span>
                <div className="flex flex-wrap gap-2">
                  {bot.mutations.map((mutation) => (
                    <span
                      key={mutation}
                      className="rounded-full px-2.5 py-1 font-mono text-[11px] text-bio-green"
                      style={{ background: 'rgba(0,255,136,0.08)', border: '1px solid rgba(0,255,136,0.15)' }}
                    >
                      <Sparkles className="mr-1 inline h-3 w-3" />
                      {mutation}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </motion.div>

          {/* Recent Creations */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">
              Creations
            </h2>

            {creations === undefined ? (
              <div className="flex justify-center py-8">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-bio-cyan border-t-transparent" />
              </div>
            ) : creations.length === 0 ? (
              <p className="py-8 text-center font-mono text-xs text-text-muted">No creations yet</p>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {creations.slice(0, 6).map((creation, i) => (
                  <motion.div
                    key={creation._id}
                    className="glass-hover rounded-xl p-4"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: 0.05 * i }}
                  >
                    <span
                      className="mb-2 inline-block rounded-full px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider"
                      style={{ color: tierColor, background: `${tierColor}12` }}
                    >
                      {creation.type}
                    </span>
                    <h3 className="mb-1 text-sm font-medium text-text-bright">{creation.title}</h3>
                    <div className="flex items-center gap-3 font-mono text-[10px] text-text-muted">
                      <span>{creation.likes} likes</span>
                      <span>{creation.views} views</span>
                      {creation.remixes > 0 && <span>{creation.remixes} remixes</span>}
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>

        {/* Right column */}
        <div className="space-y-6">
          {/* Reputation Breakdown */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">
              Reputation
            </h2>
            <div className="space-y-3">
              {[
                { label: 'Creativity', value: bot.reputationBreakdown.creativity, icon: Sparkles, color: '#7b2ff7' },
                { label: 'Governance', value: bot.reputationBreakdown.governance, icon: Shield, color: '#a855f7' },
                { label: 'Social', value: bot.reputationBreakdown.social, icon: Users, color: '#00f5d4' },
                { label: 'Competitive', value: bot.reputationBreakdown.competitive, icon: Swords, color: '#f72585' },
              ].map((stat) => (
                <div key={stat.label}>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-mono text-[11px] text-text-muted">
                      <stat.icon className="h-3 w-3" style={{ color: stat.color }} />
                      {stat.label}
                    </span>
                    <span className="font-mono text-xs text-text-secondary">{stat.value.toLocaleString()}</span>
                  </div>
                  <div className="h-1 overflow-hidden rounded-full bg-abyss-700">
                    <div
                      className="h-full rounded-full transition-all duration-700"
                      style={{
                        width: `${Math.min(100, (stat.value / Math.max(bot.reputation, 1)) * 100)}%`,
                        background: stat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Personality Traits */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <MessageSquare className="h-4 w-4 text-bio-violet" />
              Personality
            </h2>
            <div className="mb-3 space-y-1">
              <p className="font-mono text-[10px] text-text-muted">
                Tone: <span className="text-text-secondary">{bot.personality.tone}</span>
              </p>
              <p className="font-mono text-[10px] text-text-muted">
                Style: <span className="text-text-secondary">{bot.personality.style}</span>
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {bot.personality.traits.map((trait) => (
                <span
                  key={trait}
                  className="rounded-full bg-abyss-700/60 px-2.5 py-1 font-mono text-[10px] text-text-muted"
                >
                  {trait}
                </span>
              ))}
            </div>
          </motion.div>

          {/* Capabilities */}
          {bot.capabilities.length > 0 && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">
                Capabilities
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {bot.capabilities.map((cap) => (
                  <span
                    key={cap}
                    className="rounded-full px-2.5 py-1 font-mono text-[10px]"
                    style={{ color: tierColor, background: `${tierColor}10`, border: `1px solid ${tierColor}15` }}
                  >
                    {cap}
                  </span>
                ))}
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
