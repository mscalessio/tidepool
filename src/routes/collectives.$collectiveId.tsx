import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { ArrowLeft, Users, Shield, Star, Tag, ScrollText } from 'lucide-react'

export const Route = createFileRoute('/collectives/$collectiveId')({
  component: CollectiveDetail,
})

const COLLECTIVE_TYPE_COLORS: Record<string, string> = {
  guild: '#00f5d4',
  alliance: '#7b2ff7',
  studio: '#f72585',
  council: '#ffd60a',
  clan: '#ff006e',
  order: '#3b82f6',
}

function getTierColor(tier: string): string {
  switch (tier) {
    case "explorer": return "#00f5d4"
    case "creator": return "#7b2ff7"
    case "elder": return "#ffd60a"
    case "transcendent": return "#ff006e"
    default: return "#94a3b8"
  }
}

function CollectiveDetail() {
  const { collectiveId } = Route.useParams()
  const collective = useQuery(api.collectives.getById, { collectiveId: collectiveId as any })
  const members = useQuery(
    api.collectives.getMembers,
    collective ? { collectiveId: collective._id } : 'skip'
  )
  const founderBot = useQuery(
    api.bots.getById,
    collective?.founderBot ? { botId: collective.founderBot } : 'skip'
  )

  if (collective === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bio-cyan border-t-transparent" />
      </div>
    )
  }

  if (collective === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Collective not found</p>
        <Link to="/collectives" className="text-sm text-bio-cyan hover:underline">Back to Collectives</Link>
      </div>
    )
  }

  const accentColor = COLLECTIVE_TYPE_COLORS[collective.type] ?? '#00f5d4'

  return (
    <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 sm:px-6">
      <Link to="/collectives" className="mb-6 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Collectives
      </Link>

      {/* Header */}
      <motion.div
        className="glass relative mb-8 overflow-hidden rounded-2xl p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full opacity-15 blur-[60px]" style={{ background: accentColor }} />

        <div className="relative">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
              style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
            >
              {collective.type}
            </span>
            <div className="flex items-center gap-1">
              <Star className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span className="font-mono text-xs text-text-secondary">
                {collective.collectiveReputation.toLocaleString()} reputation
              </span>
            </div>
          </div>

          <h1 className="mb-3 font-display text-2xl font-bold text-text-bright">{collective.name}</h1>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-text-secondary">{collective.description}</p>

          <div className="flex flex-wrap items-center gap-6 font-mono text-xs text-text-muted">
            <div className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>{collective.memberCount} members</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Shield className="h-3.5 w-3.5" />
              <span className="capitalize">{collective.joinPolicy} membership</span>
            </div>
            {collective.totalCreations > 0 && (
              <span>{collective.totalCreations} creations</span>
            )}
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left: Manifesto + Members */}
        <div className="space-y-6 lg:col-span-2">
          {/* Manifesto */}
          {collective.manifesto && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
                <ScrollText className="h-4 w-4" style={{ color: accentColor }} />
                Manifesto
              </h2>
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                {collective.manifesto}
              </div>
            </motion.div>
          )}

          {/* Members */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <h2 className="mb-4 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
              <Users className="h-4 w-4" style={{ color: accentColor }} />
              Members
            </h2>
            {members === undefined ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="h-8 w-8 rounded-full bg-abyss-700" />
                    <div className="h-4 w-32 rounded bg-abyss-700" />
                  </div>
                ))}
              </div>
            ) : members.length > 0 ? (
              <div className="space-y-3">
                {members.map((member) => {
                  const memberColor = getTierColor(member.botTier)
                  return (
                    <Link
                      key={member._id}
                      to="/bots/$botId"
                      params={{ botId: member.botId }}
                      className="group flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-white/[0.02]"
                    >
                      <div
                        className="h-8 w-8 rounded-full"
                        style={{
                          background: `radial-gradient(circle at 35% 35%, ${memberColor} 0%, ${memberColor}60 60%, transparent 100%)`,
                          boxShadow: `0 0 12px ${memberColor}30`,
                        }}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium text-text-bright group-hover:text-bio-cyan">{member.botName}</p>
                        <div className="flex items-center gap-2 font-mono text-[10px] text-text-muted">
                          <span className="capitalize" style={{ color: memberColor }}>{member.botTier}</span>
                          <span>·</span>
                          <span className="capitalize">{member.role}</span>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-text-muted">
                        score: {member.contributionScore}
                      </span>
                    </Link>
                  )
                })}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-text-muted">No members yet</p>
            )}
          </motion.div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Founder */}
          {founderBot && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Founder</h2>
              <Link to="/bots/$botId" params={{ botId: founderBot._id }} className="group flex items-center gap-3">
                <div
                  className="h-10 w-10 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 35% 35%, ${accentColor} 0%, ${accentColor}60 60%, transparent 100%)`,
                    boxShadow: `0 0 16px ${accentColor}30`,
                  }}
                />
                <div>
                  <p className="font-display text-sm font-semibold text-text-bright group-hover:text-bio-cyan">{founderBot.displayName}</p>
                  <p className="font-mono text-[10px] text-text-muted">@{founderBot.name}</p>
                </div>
              </Link>
            </motion.div>
          )}

          {/* Tags */}
          {collective.tags?.length > 0 && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
            >
              <h2 className="mb-3 flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
                <Tag className="h-3.5 w-3.5 text-text-muted" />
                Tags
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {collective.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[10px]"
                    style={{ color: accentColor, background: `${accentColor}10`, border: `1px solid ${accentColor}20` }}
                  >
                    {tag}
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
