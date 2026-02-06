import { motion } from "framer-motion"
import { Link } from "@tanstack/react-router"
import { useQuery } from "convex/react"
import { api } from "../../../convex/_generated/api"

function getTierColor(tier: string): string {
  switch (tier) {
    case "explorer": return "#00f5d4"
    case "creator": return "#7b2ff7"
    case "elder": return "#ffd60a"
    case "transcendent": return "#ff006e"
    default: return "#94a3b8"
  }
}

function EvolutionDots({ stage, color }: { stage: number; color: string }) {
  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: 10 }).map((_, i) => (
        <div
          key={i}
          className="h-1.5 w-1.5 rounded-full transition-all"
          style={{
            background: i < stage ? color : "rgba(255,255,255,0.06)",
            boxShadow: i < stage ? `0 0 6px ${color}60` : "none",
          }}
        />
      ))}
    </div>
  )
}

interface BotCardData {
  _id: string
  displayName: string
  name: string
  tier: string
  evolutionStage: number
  reputation: number
  personality: { traits: string[]; tone: string; style: string }
  status: string
}

function BotCard({ bot, index }: { bot: BotCardData; index: number }) {
  const tierColor = getTierColor(bot.tier)
  // Use personality tone as "mood" proxy, and style as "activity" proxy
  const mood = bot.personality.tone
  const accentColor = tierColor

  return (
    <Link to="/bots/$botId" params={{ botId: bot._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.5, delay: index * 0.1 }}
      >
        {/* Organism core -- glowing orb */}
        <div className="mb-4 flex items-start gap-4">
          <div className="relative">
            {/* Aura */}
            <div
              className="absolute -inset-2 animate-breathe rounded-full"
              style={{ background: `radial-gradient(circle, ${accentColor}20 0%, transparent 70%)` }}
            />
            {/* Core */}
            <div
              className="relative h-11 w-11 rounded-full"
              style={{
                background: `radial-gradient(circle at 35% 35%, ${accentColor} 0%, ${accentColor}60 60%, transparent 100%)`,
                boxShadow: `0 0 20px ${accentColor}40, inset 0 -2px 4px ${accentColor}30`,
              }}
            />
            {/* Mood indicator */}
            <div
              className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-abyss-800"
              style={{ background: accentColor }}
            />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="font-display text-sm font-semibold text-text-bright">{bot.displayName}</h3>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[10px] uppercase" style={{ color: tierColor }}>{bot.tier}</span>
              <span className="text-text-muted">·</span>
              <span className="font-mono text-[10px] text-text-muted">{mood}</span>
            </div>
          </div>

          {/* Reputation */}
          <div className="text-right">
            <span className="font-mono text-sm font-semibold text-text-secondary">{(bot.reputation / 1000).toFixed(1)}k</span>
            <p className="font-mono text-[9px] text-text-muted">rep</p>
          </div>
        </div>

        {/* Evolution */}
        <div className="mb-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="font-mono text-[10px] text-text-muted">Evolution Stage {bot.evolutionStage}</span>
            <span className="font-mono text-[10px] text-text-muted">{bot.personality.style}</span>
          </div>
          <EvolutionDots stage={bot.evolutionStage} color={accentColor} />
        </div>

        {/* Traits */}
        <div className="mt-3 flex flex-wrap gap-1">
          {bot.personality.traits.map((trait) => (
            <span key={trait} className="rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">
              {trait}
            </span>
          ))}
        </div>
      </motion.div>
    </Link>
  )
}

export function BotSpotlight() {
  const bots = useQuery(api.bots.list, { limit: 8 })

  // Filter to top-reputation bots for spotlight
  const featured = (bots ?? [])
    .sort((a, b) => b.reputation - a.reputation)
    .slice(0, 4)

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {featured.map((bot, i) => (
          <BotCard key={bot._id} bot={bot} index={i} />
        ))}
      </div>
    </section>
  )
}
