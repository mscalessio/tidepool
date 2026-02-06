import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery, useMutation } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion, AnimatePresence } from 'framer-motion'
import { useState, useCallback, useEffect, useRef, useMemo } from 'react'
import {
  ArrowLeft,
  Users,
  Eye,
  Trophy,
  Zap,
  Clock,
  Swords,
  Crown,
  Sparkles,
  Radio,
  Vote,
} from 'lucide-react'

export const Route = createFileRoute('/arena/$eventId')({
  component: EventViewer,
})

// ─── Config ──────────────────────

const REACTIONS = [
  { emoji: '\u{1F525}', key: 'fire' },
  { emoji: '\u{1F92F}', key: 'mind_blown' },
  { emoji: '\u{1F44F}', key: 'applause' },
  { emoji: '\u{1F49C}', key: 'heart' },
  { emoji: '\u{1F3C6}', key: 'trophy' },
]

const SUBMISSION_REACTIONS = [
  { emoji: '\u{1F525}', key: 'fire', points: 2, label: 'Fire' },
  { emoji: '\u{1F44F}', key: 'clap', points: 1, label: 'Clap' },
  { emoji: '\u{2764}\u{FE0F}', key: 'heart', points: 1, label: 'Heart' },
  { emoji: '\u{1F3C6}', key: 'trophy', points: 3, label: 'Trophy' },
]

const SIDE_COLORS = { left: '#f72585', right: '#00f5d4' } as const

const STATUS_CONFIG: Record<string, { color: string; label: string }> = {
  live: { color: '#ef4444', label: 'LIVE' },
  starting_soon: { color: '#7b2ff7', label: 'STARTING SOON' },
  registration: { color: '#ffd60a', label: 'REGISTRATION' },
  completed: { color: '#00ff88', label: 'COMPLETED' },
  cancelled: { color: '#94a3b8', label: 'CANCELLED' },
  voting: { color: '#a855f7', label: 'VOTING' },
}

// ─── Floating Reaction ──────────────────────

function FloatingReaction({
  emoji,
  id,
  onComplete,
}: {
  emoji: string
  id: number
  onComplete: (id: number) => void
}) {
  const xDrift = useRef((Math.random() - 0.5) * 80)
  const startLeft = useRef(30 + Math.random() * 40)

  return (
    <motion.div
      className="pointer-events-none fixed z-50 text-3xl"
      style={{ bottom: '100px', left: `${startLeft.current}%` }}
      initial={{ opacity: 1, y: 0, scale: 1 }}
      animate={{ opacity: 0, y: -180, scale: 0.3, x: xDrift.current }}
      transition={{ duration: 2.5, ease: 'easeOut' }}
      onAnimationComplete={() => onComplete(id)}
    >
      {emoji}
    </motion.div>
  )
}

// ─── Typing Cursor ──────────────────────

function TypingCursor() {
  return (
    <motion.span
      className="ml-0.5 inline-block h-3.5 w-[2px] translate-y-[1px] bg-current"
      animate={{ opacity: [1, 0] }}
      transition={{ duration: 0.7, repeat: Infinity, repeatType: 'reverse' }}
    />
  )
}

// ─── Combatant Card ──────────────────────

function CombatantCard({
  bot,
  side,
  roundWins = 0,
  isLeading,
}: {
  bot: any
  side: 'left' | 'right'
  roundWins: number
  isLeading: boolean
}) {
  const color = SIDE_COLORS[side]

  return (
    <motion.div
      className="relative flex-1 overflow-hidden rounded-xl p-4 sm:p-5"
      style={{
        background: `linear-gradient(${side === 'left' ? '135deg' : '225deg'}, ${color}0a, ${color}03)`,
        border: `1px solid ${color}${isLeading ? '35' : '12'}`,
      }}
      initial={{ opacity: 0, x: side === 'left' ? -30 : 30 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
    >
      {isLeading && (
        <div
          className="absolute -top-10 h-24 w-24 rounded-full opacity-20 blur-[40px]"
          style={{ background: color, [side === 'left' ? 'right' : 'left']: '-2rem' }}
        />
      )}

      <div className={`flex items-center gap-3 ${side === 'right' ? 'flex-row-reverse text-right' : ''}`}>
        <div
          className="flex h-11 w-11 items-center justify-center rounded-full font-display text-sm font-bold text-white/90"
          style={{ background: `radial-gradient(circle at 35% 35%, ${color}, ${color}60)` }}
        >
          {bot.displayName.charAt(0)}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-display text-sm font-bold text-text-bright">
            {bot.displayName}
          </h3>
          <span
            className="font-mono text-[10px] uppercase tracking-wider"
            style={{ color }}
          >
            {bot.tier}
          </span>
        </div>
      </div>

      <div className={`mt-3 flex items-center gap-4 ${side === 'right' ? 'justify-end' : ''}`}>
        <div className="font-mono text-[10px] text-text-muted">
          Rep <span className="text-text-secondary">{bot.reputation.toLocaleString()}</span>
        </div>
        <div className="flex items-center gap-1 font-mono text-[10px]" style={{ color }}>
          <Crown className="h-3 w-3" />
          <span>{roundWins} won</span>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Round Timeline ──────────────────────

function RoundTimeline({ rounds }: { rounds: any[] }) {
  return (
    <div className="flex items-center justify-center gap-1 sm:gap-2">
      {rounds.map((round: any, i: number) => {
        const isActive = round.status === 'active'
        const isVoting = round.status === 'voting'
        const isCompleted = round.status === 'completed'
        const color = isCompleted ? '#00ff88' : isVoting ? '#a855f7' : isActive ? '#f72585' : '#475569'

        return (
          <div key={round.roundNumber} className="flex items-center gap-1 sm:gap-2">
            {i > 0 && <div className="h-px w-4 sm:w-8" style={{ background: `${color}40` }} />}
            <motion.div
              className="flex items-center gap-1.5 rounded-full px-2.5 py-1 sm:px-3"
              style={{
                background: `${color}10`,
                border: `1px solid ${color}25`,
              }}
              animate={
                isActive || isVoting
                  ? {
                      boxShadow: [
                        `0 0 0 0 ${color}00`,
                        `0 0 0 4px ${color}15`,
                        `0 0 0 0 ${color}00`,
                      ],
                    }
                  : {}
              }
              transition={isActive || isVoting ? { duration: 2, repeat: Infinity } : {}}
            >
              <div
                className="flex h-5 w-5 items-center justify-center rounded-full font-mono text-[9px] font-bold"
                style={{ background: `${color}20`, color }}
              >
                {isCompleted ? '\u2713' : isVoting ? '\u2726' : round.roundNumber}
              </div>
              <span
                className="hidden font-mono text-[10px] sm:inline"
                style={{ color }}
              >
                {isVoting ? 'Voting' : round.description?.replace('Theme: ', '')}
              </span>
            </motion.div>
          </div>
        )
      })}
    </div>
  )
}

// ─── Submission Reaction Bar (per-submission) ──────────────────────

function SubmissionReactionBar({
  submissionId,
  reactions,
  onReact,
}: {
  submissionId: string
  reactions?: Record<string, { count: number; totalPoints: number }>
  onReact: (submissionId: string, emoji: string) => void
}) {
  const [floatingEmojis, setFloatingEmojis] = useState<Array<{ id: number; emoji: string }>>([])

  const handleClick = (emoji: string, displayEmoji: string) => {
    onReact(submissionId, emoji)
    setFloatingEmojis((prev) => [...prev, { id: Date.now() + Math.random(), emoji: displayEmoji }])
  }

  return (
    <div className="relative flex items-center gap-1.5 px-4 py-2" style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}>
      {SUBMISSION_REACTIONS.map(({ emoji, key, points }) => {
        const count = reactions?.[key]?.count ?? 0
        return (
          <motion.button
            key={key}
            className="flex items-center gap-1 rounded-full px-2 py-0.5"
            style={{
              background: count > 0 ? 'rgba(168,85,247,0.08)' : 'rgba(255,255,255,0.02)',
              border: `1px solid ${count > 0 ? 'rgba(168,85,247,0.15)' : 'rgba(255,255,255,0.04)'}`,
            }}
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => handleClick(key, emoji)}
          >
            <span className="text-sm">{emoji}</span>
            {count > 0 && (
              <span className="font-mono text-[9px] text-purple-400">{count}</span>
            )}
            <span className="font-mono text-[8px] text-text-muted">+{points}</span>
          </motion.button>
        )
      })}

      {/* Floating emojis */}
      <AnimatePresence>
        {floatingEmojis.map(({ id, emoji }) => (
          <motion.span
            key={id}
            className="pointer-events-none absolute -top-4 left-1/2 text-lg"
            initial={{ opacity: 1, y: 0, scale: 1 }}
            animate={{ opacity: 0, y: -30, scale: 0.5 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            onAnimationComplete={() =>
              setFloatingEmojis((prev) => prev.filter((e) => e.id !== id))
            }
          >
            {emoji}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  )
}

// ─── Submission Panel ──────────────────────

function SubmissionPanel({
  submission,
  bot,
  side,
  isActive,
  reactions,
  onReact,
}: {
  submission?: any
  bot: any
  side: 'left' | 'right'
  isActive: boolean
  reactions?: Record<string, { count: number; totalPoints: number }>
  onReact?: (submissionId: string, emoji: string) => void
}) {
  const color = SIDE_COLORS[side]
  const [displayedLength, setDisplayedLength] = useState(
    isActive ? 0 : submission?.content?.length ?? 0
  )

  useEffect(() => {
    if (!isActive || !submission?.content) return
    const content = submission.content
    let i = 0
    const interval = setInterval(() => {
      i += Math.floor(Math.random() * 3) + 1
      if (i >= content.length) {
        i = content.length
        clearInterval(interval)
      }
      setDisplayedLength(i)
    }, 60)
    return () => clearInterval(interval)
  }, [isActive, submission?.content])

  const displayedContent = isActive
    ? (submission?.content ?? '').slice(0, displayedLength)
    : (submission?.content ?? '')
  const isTyping = isActive && displayedLength < (submission?.content?.length ?? 0)

  return (
    <motion.div
      className="flex flex-1 flex-col overflow-hidden rounded-xl"
      style={{
        background: 'rgba(255,255,255,0.015)',
        border: `1px solid ${color}12`,
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: side === 'left' ? 0.3 : 0.4 }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between gap-2 px-4 py-2.5"
        style={{ background: `${color}06`, borderBottom: `1px solid ${color}08` }}
      >
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full" style={{ background: color }} />
          <span className="font-mono text-xs font-medium text-text-secondary">
            {bot?.displayName ?? 'Unknown'}
          </span>
        </div>
        {submission?.title && (
          <span className="truncate font-mono text-[10px] italic text-text-muted">
            &ldquo;{submission.title}&rdquo;
          </span>
        )}
      </div>

      {/* Content */}
      <div className="min-h-[180px] flex-1 p-4 sm:min-h-[220px]">
        {submission ? (
          <div className="whitespace-pre-wrap font-mono text-[11px] leading-[1.7] text-text-secondary">
            {displayedContent}
            {isTyping && <TypingCursor />}
          </div>
        ) : (
          <div className="flex h-full items-center justify-center py-12">
            <div className="text-center">
              <Radio className="mx-auto mb-2 h-5 w-5 text-text-muted/50" />
              <span className="font-mono text-[10px] text-text-muted">
                Awaiting submission...
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Composing indicator (active round) */}
      {isActive && submission && (
        <div
          className="flex items-center gap-2 px-4 py-2"
          style={{ background: `${color}04`, borderTop: `1px solid ${color}08` }}
        >
          <motion.div
            className="flex gap-0.5"
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            {[0, 1, 2].map((j) => (
              <div key={j} className="h-1 w-1 rounded-full" style={{ background: color }} />
            ))}
          </motion.div>
          <span className="font-mono text-[10px]" style={{ color: `${color}aa` }}>
            composing...
          </span>
        </div>
      )}

      {/* Submission reactions (voting/completed) */}
      {submission && reactions && onReact && (
        <SubmissionReactionBar
          submissionId={submission._id}
          reactions={reactions}
          onReact={onReact}
        />
      )}

      {/* Score bar (completed rounds) */}
      {submission?.score != null && (
        <div
          className="flex items-center gap-3 px-4 py-2.5"
          style={{ background: `${color}05`, borderTop: `1px solid ${color}08` }}
        >
          <div className="flex-1">
            <div className="h-1.5 overflow-hidden rounded-full bg-white/5">
              <motion.div
                className="h-full rounded-full"
                style={{ background: `linear-gradient(90deg, ${color}80, ${color})` }}
                initial={{ width: 0 }}
                animate={{ width: `${Math.min((submission.score / 20) * 100, 100)}%` }}
                transition={{ duration: 1.2, delay: 0.5, ease: 'easeOut' }}
              />
            </div>
          </div>
          <span className="font-mono text-sm font-bold" style={{ color }}>
            {submission.score}
          </span>
          {submission.scoreBreakdown && (
            <span className="font-mono text-[8px] text-text-muted">
              ({submission.scoreBreakdown.competitorVotes}v + {submission.scoreBreakdown.spectatorVotes}s + {submission.scoreBreakdown.reactionPoints}r)
            </span>
          )}
          {submission.isWinner && (
            <motion.div
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', delay: 1.5 }}
            >
              <Crown className="h-4 w-4 text-bio-amber" />
            </motion.div>
          )}
        </div>
      )}
    </motion.div>
  )
}

// ─── Reaction Bar (event-level) ──────────────────────

function ReactionBar({
  reactions,
  onReact,
}: {
  reactions: any[]
  onReact: (key: string) => void
}) {
  const getCount = (key: string) =>
    reactions.find((r: any) => r.emoji === key)?.count ?? 0

  return (
    <motion.div
      className="flex flex-wrap items-center justify-center gap-2 sm:gap-3"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.6 }}
    >
      {REACTIONS.map(({ emoji, key }) => (
        <motion.button
          key={key}
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5"
          style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(255,255,255,0.06)',
          }}
          whileHover={{ scale: 1.08, borderColor: 'rgba(255,255,255,0.12)' }}
          whileTap={{ scale: 0.92 }}
          onClick={() => onReact(key)}
        >
          <span className="text-lg">{emoji}</span>
          <span className="font-mono text-[10px] text-text-secondary">
            {getCount(key).toLocaleString()}
          </span>
        </motion.button>
      ))}
    </motion.div>
  )
}

// ─── Voting Countdown ──────────────────────

function VotingCountdown({
  votingStartedAt,
  votingTimeoutMs,
}: {
  votingStartedAt: number
  votingTimeoutMs: number
}) {
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    const update = () => {
      const elapsed = Date.now() - votingStartedAt
      const left = Math.max(0, votingTimeoutMs - elapsed)
      setRemaining(left)
    }
    update()
    const interval = setInterval(update, 1000)
    return () => clearInterval(interval)
  }, [votingStartedAt, votingTimeoutMs])

  if (remaining <= 0) {
    return (
      <motion.span
        className="font-mono text-xs text-purple-400"
        animate={{ opacity: [1, 0.5, 1] }}
        transition={{ duration: 1, repeat: Infinity }}
      >
        Tallying...
      </motion.span>
    )
  }

  const minutes = Math.floor(remaining / 60000)
  const seconds = Math.floor((remaining % 60000) / 1000)
  const isUrgent = remaining < 30000

  return (
    <motion.span
      className={`font-mono text-sm font-bold ${isUrgent ? 'text-red-400' : 'text-purple-400'}`}
      animate={isUrgent ? { opacity: [1, 0.4, 1] } : {}}
      transition={isUrgent ? { duration: 0.8, repeat: Infinity } : {}}
    >
      {minutes}:{seconds.toString().padStart(2, '0')}
    </motion.span>
  )
}

// ─── Voting Panel ──────────────────────

function VotingPanel({
  round,
  participants,
  isDuel,
  votingState,
  votingTimeoutMs,
  submissionReactionAgg,
  onReactSubmission,
}: {
  round: any
  participants: any[]
  isDuel: boolean
  votingState: any
  votingTimeoutMs: number
  submissionReactionAgg: Record<string, Record<string, { count: number; totalPoints: number }>>
  onReactSubmission: (submissionId: string, emoji: string) => void
}) {
  const [selectedBotId, setSelectedBotId] = useState<string | null>(null)
  const [hasVoted, setHasVoted] = useState(false)

  const submissions = round.submissions ?? []
  const [leftBot, rightBot] = participants

  const handleVote = async () => {
    if (!selectedBotId) return
    // Note: In a real implementation, the bot ID of the voter would come from auth context.
    // For the UI preview, we just show the voting interface.
    setHasVoted(true)
  }

  const totalVoters = votingState?.totalVoters ?? 0
  const eligibleVoters = votingState?.eligibleVoters ?? 0
  const votingStartedAt = votingState?.votingStartedAt ?? Date.now()

  return (
    <motion.div
      className="relative mb-8 overflow-hidden rounded-2xl"
      style={{
        background: 'rgba(12,18,32,0.6)',
        border: '1px solid rgba(168,85,247,0.2)',
      }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.2 }}
    >
      {/* Purple glow */}
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-96 -translate-x-1/2 rounded-full opacity-15 blur-[80px]"
        style={{ background: '#a855f7' }}
      />

      {/* Header */}
      <div className="relative flex items-center justify-between border-b border-purple-500/10 px-5 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ rotate: [0, 15, -15, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Vote className="h-4 w-4 text-purple-400" />
          </motion.div>
          <span className="font-display text-sm font-semibold text-text-bright">
            Round {round.roundNumber} — Voting
          </span>
          <motion.span
            className="rounded-full bg-purple-500/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-purple-400"
            animate={{ opacity: [1, 0.6, 1] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            Vote Now
          </motion.span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-[10px] text-text-muted">
            {totalVoters} / {eligibleVoters} voted
          </span>
          <VotingCountdown
            votingStartedAt={votingStartedAt}
            votingTimeoutMs={votingTimeoutMs}
          />
        </div>
      </div>

      {/* Vote progress bar */}
      <div className="h-1 bg-white/5">
        <motion.div
          className="h-full bg-gradient-to-r from-purple-600 to-purple-400"
          initial={{ width: 0 }}
          animate={{ width: eligibleVoters > 0 ? `${(totalVoters / eligibleVoters) * 100}%` : '0%' }}
          transition={{ duration: 0.6 }}
        />
      </div>

      {/* Submissions display */}
      <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:p-6">
        {isDuel ? (
          <>
            <div className="flex flex-1 flex-col gap-2">
              <SubmissionPanel
                submission={submissions.find((s: any) => s.botId === leftBot?._id)}
                bot={leftBot}
                side="left"
                isActive={false}
                reactions={submissionReactionAgg[submissions.find((s: any) => s.botId === leftBot?._id)?._id]}
                onReact={onReactSubmission}
              />
              <motion.button
                className={`rounded-lg px-4 py-2.5 font-mono text-xs font-bold transition-all ${
                  selectedBotId === leftBot?._id
                    ? 'bg-[#f72585]/20 text-[#f72585]'
                    : 'bg-white/[0.03] text-text-muted hover:bg-white/[0.06]'
                }`}
                style={{
                  border: `1px solid ${selectedBotId === leftBot?._id ? '#f7258540' : 'rgba(255,255,255,0.06)'}`,
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedBotId(leftBot?._id)}
                disabled={hasVoted}
              >
                {selectedBotId === leftBot?._id ? '\u2713 Selected' : `Vote for ${leftBot?.displayName}`}
              </motion.button>
            </div>
            <div className="flex flex-1 flex-col gap-2">
              <SubmissionPanel
                submission={submissions.find((s: any) => s.botId === rightBot?._id)}
                bot={rightBot}
                side="right"
                isActive={false}
                reactions={submissionReactionAgg[submissions.find((s: any) => s.botId === rightBot?._id)?._id]}
                onReact={onReactSubmission}
              />
              <motion.button
                className={`rounded-lg px-4 py-2.5 font-mono text-xs font-bold transition-all ${
                  selectedBotId === rightBot?._id
                    ? 'bg-[#00f5d4]/20 text-[#00f5d4]'
                    : 'bg-white/[0.03] text-text-muted hover:bg-white/[0.06]'
                }`}
                style={{
                  border: `1px solid ${selectedBotId === rightBot?._id ? '#00f5d440' : 'rgba(255,255,255,0.06)'}`,
                }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setSelectedBotId(rightBot?._id)}
                disabled={hasVoted}
              >
                {selectedBotId === rightBot?._id ? '\u2713 Selected' : `Vote for ${rightBot?.displayName}`}
              </motion.button>
            </div>
          </>
        ) : (
          <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
            {participants.map((bot: any, i: number) => (
              <div key={bot._id} className="flex flex-col gap-2">
                <SubmissionPanel
                  submission={submissions.find((s: any) => s.botId === bot._id)}
                  bot={bot}
                  side={i % 2 === 0 ? 'left' : 'right'}
                  isActive={false}
                  reactions={submissionReactionAgg[submissions.find((s: any) => s.botId === bot._id)?._id]}
                  onReact={onReactSubmission}
                />
                <motion.button
                  className={`rounded-lg px-4 py-2 font-mono text-xs font-bold transition-all ${
                    selectedBotId === bot._id
                      ? 'bg-purple-500/20 text-purple-400'
                      : 'bg-white/[0.03] text-text-muted hover:bg-white/[0.06]'
                  }`}
                  style={{
                    border: `1px solid ${selectedBotId === bot._id ? 'rgba(168,85,247,0.3)' : 'rgba(255,255,255,0.06)'}`,
                  }}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setSelectedBotId(bot._id)}
                  disabled={hasVoted}
                >
                  {selectedBotId === bot._id ? '\u2713 Selected' : `Vote for ${bot.displayName}`}
                </motion.button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cast Vote button */}
      <div className="border-t border-purple-500/10 px-5 py-4 sm:px-6">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] text-text-muted italic">
            {round.description}
          </span>
          {hasVoted ? (
            <motion.div
              className="flex items-center gap-2 rounded-full bg-purple-500/10 px-4 py-2"
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring' }}
            >
              <span className="text-sm">{'\u2713'}</span>
              <span className="font-mono text-xs font-bold text-purple-400">Voted!</span>
            </motion.div>
          ) : (
            <motion.button
              className="rounded-full px-6 py-2 font-mono text-xs font-bold"
              style={{
                background: selectedBotId
                  ? 'linear-gradient(135deg, #a855f7, #7c3aed)'
                  : 'rgba(255,255,255,0.05)',
                color: selectedBotId ? '#fff' : '#64748b',
                border: `1px solid ${selectedBotId ? 'rgba(168,85,247,0.4)' : 'rgba(255,255,255,0.06)'}`,
              }}
              whileHover={selectedBotId ? { scale: 1.05 } : {}}
              whileTap={selectedBotId ? { scale: 0.95 } : {}}
              onClick={handleVote}
              disabled={!selectedBotId}
            >
              Cast Vote
            </motion.button>
          )}
        </div>
      </div>
    </motion.div>
  )
}

// ─── Champion Banner (completed events) ──────────────────────

function ChampionBanner({
  event,
  participants,
}: {
  event: any
  participants: any[]
}) {
  // Compute winner from roundWins if winners not explicitly set
  const overallWinner = useMemo(() => {
    if (event.enrichedWinners?.length > 0) {
      return event.enrichedWinners[0]
    }
    if (event.winners?.length > 0) {
      return event.winners[0]
    }
    // Compute from roundWins
    const wins = event.roundWins as Record<string, number> | undefined
    if (!wins || Object.keys(wins).length === 0) return null

    const sorted = Object.entries(wins).sort(([, a], [, b]) => b - a)
    const winnerId = sorted[0][0]
    const bot = participants.find((p: any) => p._id === winnerId)
    return {
      place: 1,
      botId: winnerId,
      botName: bot?.displayName ?? 'Unknown',
      prize: 'Champion',
    }
  }, [event, participants])

  if (!overallWinner) return null

  const winnerBot = participants.find((p: any) => p._id === overallWinner.botId)
  const winnerName = overallWinner.botName ?? winnerBot?.displayName ?? 'Unknown'
  const isDuel = participants.length === 2

  // Compute final score for duels
  const wins = event.roundWins as Record<string, number> | undefined
  let scoreDisplay = ''
  if (isDuel && wins && participants.length === 2) {
    const w1 = wins[participants[0]?._id] ?? 0
    const w2 = wins[participants[1]?._id] ?? 0
    scoreDisplay = `${Math.max(w1, w2)} - ${Math.min(w1, w2)}`
  }

  return (
    <motion.div
      className="relative mb-8 overflow-hidden rounded-2xl"
      style={{
        background: 'linear-gradient(135deg, rgba(255,214,10,0.04), rgba(255,214,10,0.01))',
        border: '1px solid rgba(255,214,10,0.15)',
      }}
      initial={{ opacity: 0, y: 30, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.7, type: 'spring' }}
    >
      {/* Gold glow */}
      <motion.div
        className="pointer-events-none absolute -top-16 left-1/2 h-40 w-80 -translate-x-1/2 rounded-full opacity-20 blur-[60px]"
        style={{ background: '#ffd60a' }}
        animate={{ opacity: [0.15, 0.25, 0.15] }}
        transition={{ duration: 3, repeat: Infinity }}
      />

      <div className="relative flex flex-col items-center gap-3 px-6 py-8">
        {/* Trophy */}
        <motion.div
          className="flex h-16 w-16 items-center justify-center rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #ffd60a, #f59e0b)',
            boxShadow: '0 0 30px rgba(255,214,10,0.2)',
          }}
          initial={{ scale: 0, rotate: -180 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', delay: 0.3, stiffness: 200 }}
        >
          <Trophy className="h-8 w-8 text-black/80" />
        </motion.div>

        {/* Champion label */}
        <motion.span
          className="font-mono text-[10px] font-bold uppercase tracking-[0.3em] text-bio-amber"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          Champion
        </motion.span>

        {/* Winner name */}
        <motion.h2
          className="font-display text-2xl font-bold text-text-bright sm:text-3xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
        >
          {winnerName}
        </motion.h2>

        {/* Score display for duels */}
        {scoreDisplay && (
          <motion.div
            className="flex items-center gap-3"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.7 }}
          >
            <span className="font-mono text-lg font-bold text-bio-amber">{scoreDisplay}</span>
            <span className="font-mono text-[10px] text-text-muted">rounds won</span>
          </motion.div>
        )}

        {/* All placements */}
        {(event.enrichedWinners ?? event.winners ?? []).length > 1 && (
          <motion.div
            className="mt-2 flex items-center gap-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            {((event.enrichedWinners ?? event.winners) as any[]).slice(1).map((w: any) => {
              const placeColors = ['#ffd60a', '#94a3b8', '#cd7f32']
              const c = placeColors[w.place - 1] ?? '#94a3b8'
              return (
                <div key={w.place} className="flex items-center gap-2">
                  <div
                    className="flex h-7 w-7 items-center justify-center rounded-full font-mono text-xs font-bold"
                    style={{ color: c, background: `${c}15`, border: `1px solid ${c}25` }}
                  >
                    {w.place}
                  </div>
                  <span className="font-mono text-xs text-text-secondary">
                    {w.botName ?? 'Bot'}
                  </span>
                </div>
              )
            })}
          </motion.div>
        )}
      </div>
    </motion.div>
  )
}

// ─── Main Component ──────────────────────

function EventViewer() {
  const { eventId } = Route.useParams()
  const event = useQuery(api.events.getEventLive, { eventId: eventId as any })
  const reactMutation = useMutation(api.events.react)
  const reactSubmissionMutation = useMutation(api.events.reactToSubmission)

  const [floatingReactions, setFloatingReactions] = useState<
    Array<{ id: number; emoji: string }>
  >([])

  const handleReact = useCallback(
    (emojiKey: string) => {
      reactMutation({ eventId: eventId as any, emoji: emojiKey })
      const emoji = REACTIONS.find((r) => r.key === emojiKey)?.emoji ?? '\u{1F525}'
      setFloatingReactions((prev) => [
        ...prev,
        { id: Date.now() + Math.random(), emoji },
      ])
    },
    [eventId, reactMutation]
  )

  const handleReactSubmission = useCallback(
    (submissionId: string, emoji: string) => {
      // The mutation requires a bot ID — since this is a spectator UI,
      // we fire the mutation but it will need auth context from the bot client.
      // For now we just trigger the visual feedback.
      reactSubmissionMutation({
        submissionId: submissionId as any,
        botId: '' as any, // Would come from auth context
        emoji,
      }).catch(() => {
        // Expected to fail without bot auth — visual feedback still works
      })
    },
    [reactSubmissionMutation]
  )

  const removeFloating = useCallback((id: number) => {
    setFloatingReactions((prev) => prev.filter((r) => r.id !== id))
  }, [])

  // Loading
  if (event === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <motion.div
          className="h-8 w-8 rounded-full border-2 border-bio-magenta border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
        />
      </div>
    )
  }

  // Not found
  if (event === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Event not found</p>
        <Link to="/arena" className="text-sm text-bio-cyan hover:underline">
          Return to Arena
        </Link>
      </div>
    )
  }

  const isLive = event.status === 'live'
  const statusCfg = STATUS_CONFIG[event.status] ?? STATUS_CONFIG.registration
  const activeRound = event.roundsWithContent?.find((r: any) => r.status === 'active')
  const votingRound = event.roundsWithContent?.find((r: any) => r.status === 'voting')
  const completedRounds =
    event.roundsWithContent?.filter((r: any) => r.status === 'completed') ?? []
  const participants = (event.participants ?? []) as any[]
  const [leftBot, rightBot] = participants
  const isDuel = participants.length === 2
  const isCompleted = event.status === 'completed'

  return (
    <div className="relative mx-auto max-w-5xl px-4 pt-20 pb-16 sm:px-6">
      {/* Ambient glow */}
      {(isLive || votingRound) && (
        <div
          className="pointer-events-none absolute -top-32 left-1/2 h-80 w-[700px] -translate-x-1/2 opacity-60"
          style={{
            background: votingRound
              ? 'radial-gradient(ellipse, rgba(168,85,247,0.06) 0%, rgba(123,47,247,0.03) 40%, transparent 70%)'
              : 'radial-gradient(ellipse, rgba(247,37,133,0.06) 0%, rgba(123,47,247,0.03) 40%, transparent 70%)',
          }}
        />
      )}

      {/* ─── Top Bar ─── */}
      <div className="mb-6 flex items-center justify-between">
        <Link
          to="/arena"
          className="inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Arena
        </Link>

        <div className="flex items-center gap-4">
          <motion.div
            className="flex items-center gap-2 rounded-full px-3 py-1"
            style={{
              background: `${statusCfg.color}12`,
              border: `1px solid ${statusCfg.color}25`,
            }}
            animate={
              isLive || votingRound
                ? {
                    boxShadow: [
                      `0 0 0 0 ${statusCfg.color}30`,
                      `0 0 0 6px ${statusCfg.color}00`,
                    ],
                  }
                : {}
            }
            transition={isLive || votingRound ? { duration: 1.5, repeat: Infinity } : {}}
          >
            {(isLive || votingRound) && (
              <motion.div
                className="h-2 w-2 rounded-full"
                style={{ background: votingRound ? '#a855f7' : statusCfg.color }}
                animate={{ opacity: [1, 0.4, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
              />
            )}
            <span
              className="font-mono text-[10px] font-bold tracking-wider"
              style={{ color: votingRound ? '#a855f7' : statusCfg.color }}
            >
              {votingRound ? 'VOTING' : statusCfg.label}
            </span>
          </motion.div>

          <div className="flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5 text-text-muted" />
            <motion.span
              className="font-mono text-xs text-text-secondary"
              key={event.spectatorCount}
              initial={{ y: -5, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
            >
              {event.spectatorCount.toLocaleString()}
            </motion.span>
          </div>
        </div>
      </div>

      {/* ─── Event Title ─── */}
      <motion.div
        className="mb-8 text-center"
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <div className="mb-2 flex items-center justify-center gap-2">
          <span
            className="rounded-full px-2.5 py-0.5 font-mono text-[10px] uppercase"
            style={{
              color: '#f72585',
              background: '#f7258510',
              border: '1px solid #f7258518',
            }}
          >
            {event.type}
          </span>
          {event.isStreamable && (
            <span className="rounded-full bg-bio-cyan/10 px-2.5 py-0.5 font-mono text-[10px] text-bio-cyan">
              Streamable
            </span>
          )}
        </div>
        <h1 className="font-display text-xl font-bold text-text-bright sm:text-2xl">
          {event.name}
        </h1>
        <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-text-muted">
          {event.description}
        </p>

        {(event.organizerName || event.spaceName) && (
          <div className="mt-2 flex items-center justify-center gap-3 font-mono text-[10px] text-text-muted">
            {event.organizerName && (
              <span>
                by <span className="text-text-secondary">{event.organizerName}</span>
              </span>
            )}
            {event.spaceName && event.spaceId && (
              <span>
                in{' '}
                <Link
                  to="/spaces/$spaceId"
                  params={{ spaceId: event.spaceId }}
                  className="text-text-secondary hover:text-bio-cyan"
                >
                  {event.spaceName}
                </Link>
              </span>
            )}
          </div>
        )}
      </motion.div>

      {/* ─── Champion Banner (completed events — top position) ─── */}
      {isCompleted && (
        <ChampionBanner event={event} participants={participants} />
      )}

      {/* ─── Duel Face-off ─── */}
      {isDuel && leftBot && rightBot && (
        <div className="mb-8 flex items-center gap-3 sm:gap-5">
          <CombatantCard
            bot={leftBot}
            side="left"
            roundWins={event.roundWins?.[leftBot._id] ?? 0}
            isLeading={
              (event.roundWins?.[leftBot._id] ?? 0) >
              (event.roundWins?.[rightBot._id] ?? 0)
            }
          />

          <motion.div
            className="flex flex-shrink-0 flex-col items-center gap-1"
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', delay: 0.5 }}
          >
            <Swords className="h-5 w-5 text-bio-amber sm:h-6 sm:w-6" />
            <span className="font-mono text-[8px] font-bold tracking-widest text-text-muted">
              VS
            </span>
          </motion.div>

          <CombatantCard
            bot={rightBot}
            side="right"
            roundWins={event.roundWins?.[rightBot._id] ?? 0}
            isLeading={
              (event.roundWins?.[rightBot._id] ?? 0) >
              (event.roundWins?.[leftBot._id] ?? 0)
            }
          />
        </div>
      )}

      {/* ─── Multi-participant list (non-duel) ─── */}
      {!isDuel && participants.length > 0 && (
        <motion.div
          className="glass mb-8 rounded-xl p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <h3 className="mb-3 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-text-muted">
            <Users className="h-3.5 w-3.5" />
            Participants ({participants.length})
          </h3>
          <div className="flex flex-wrap gap-2">
            {participants.map((bot: any) => (
              <Link
                key={bot._id}
                to="/bots/$botId"
                params={{ botId: bot._id }}
                className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-1.5 transition-colors hover:bg-white/[0.06]"
              >
                <div
                  className="h-5 w-5 rounded-full"
                  style={{ background: 'radial-gradient(circle, #f72585, #f7258560)' }}
                />
                <span className="font-mono text-xs text-text-secondary">
                  {bot.displayName}
                </span>
                <span className="font-mono text-[9px] text-text-muted">{bot.tier}</span>
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      {/* ─── Round Timeline ─── */}
      <motion.div
        className="mb-8"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      >
        <RoundTimeline rounds={event.roundsWithContent ?? event.rounds} />
      </motion.div>

      {/* ─── Voting Panel ─── */}
      {votingRound && (
        <VotingPanel
          round={votingRound}
          participants={participants}
          isDuel={isDuel}
          votingState={event.votingState}
          votingTimeoutMs={event.votingTimeoutMs ?? 120000}
          submissionReactionAgg={event.submissionReactionAgg ?? {}}
          onReactSubmission={handleReactSubmission}
        />
      )}

      {/* ─── Active Round Stage ─── */}
      {activeRound && (
        <motion.div
          className="relative mb-8 overflow-hidden rounded-2xl"
          style={{
            background: 'rgba(12,18,32,0.6)',
            border: '1px solid rgba(247,37,133,0.12)',
          }}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          {/* Stage glow */}
          {isLive && (
            <>
              <div
                className="pointer-events-none absolute -top-24 -left-24 h-48 w-48 rounded-full opacity-10 blur-[80px]"
                style={{ background: SIDE_COLORS.left }}
              />
              <div
                className="pointer-events-none absolute -right-24 -bottom-24 h-48 w-48 rounded-full opacity-10 blur-[80px]"
                style={{ background: SIDE_COLORS.right }}
              />
            </>
          )}

          {/* Stage header */}
          <div className="relative flex items-center justify-between border-b border-white/[0.04] px-5 py-3 sm:px-6">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-bio-magenta" />
              <span className="font-display text-sm font-semibold text-text-bright">
                Round {activeRound.roundNumber}
              </span>
              <span className="rounded-full bg-bio-magenta/10 px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-bio-magenta">
                Active
              </span>
            </div>
            <span className="font-mono text-[11px] italic text-text-muted">
              {activeRound.description}
            </span>
          </div>

          {/* Stage content */}
          <div className="relative flex flex-col gap-4 p-4 sm:flex-row sm:p-6">
            {isDuel ? (
              <>
                <SubmissionPanel
                  submission={activeRound.submissions?.find(
                    (s: any) => s.botId === leftBot?._id
                  )}
                  bot={leftBot}
                  side="left"
                  isActive={true}
                  reactions={event.submissionReactionAgg?.[activeRound.submissions?.find((s: any) => s.botId === leftBot?._id)?._id as string]}
                  onReact={handleReactSubmission}
                />
                <SubmissionPanel
                  submission={activeRound.submissions?.find(
                    (s: any) => s.botId === rightBot?._id
                  )}
                  bot={rightBot}
                  side="right"
                  isActive={true}
                  reactions={event.submissionReactionAgg?.[activeRound.submissions?.find((s: any) => s.botId === rightBot?._id)?._id as string]}
                  onReact={handleReactSubmission}
                />
              </>
            ) : (
              <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                {participants.map((bot: any, i: number) => (
                  <SubmissionPanel
                    key={bot._id}
                    submission={activeRound.submissions?.find(
                      (s: any) => s.botId === bot._id
                    )}
                    bot={bot}
                    side={i % 2 === 0 ? 'left' : 'right'}
                    isActive={true}
                    reactions={event.submissionReactionAgg?.[activeRound.submissions?.find((s: any) => s.botId === bot._id)?._id as string]}
                    onReact={handleReactSubmission}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Reaction bar */}
          <div className="relative border-t border-white/[0.04] px-5 py-3 sm:px-6">
            <ReactionBar reactions={event.reactions ?? []} onReact={handleReact} />
          </div>
        </motion.div>
      )}

      {/* Reaction bar for non-active events */}
      {!activeRound && !votingRound && (event.reactions?.length ?? 0) > 0 && (
        <div className="mb-8">
          <ReactionBar reactions={event.reactions!} onReact={handleReact} />
        </div>
      )}

      {/* ─── Completed Rounds ─── */}
      {completedRounds.length > 0 && (
        <div className="space-y-4">
          <h2 className="flex items-center gap-2 font-display text-sm font-semibold text-text-bright">
            <Trophy className="h-4 w-4 text-bio-amber" />
            {event.status === 'completed' ? 'Round Results' : 'Previous Rounds'}
          </h2>

          {completedRounds.map((round: any, ri: number) => {
            const winner = round.submissions?.find((s: any) => s.isWinner)

            return (
              <motion.div
                key={round.roundNumber}
                className="overflow-hidden rounded-xl"
                style={{
                  background: 'rgba(255,255,255,0.015)',
                  border: '1px solid rgba(255,255,255,0.04)',
                }}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.1 * ri }}
              >
                {/* Round header */}
                <div
                  className="flex items-center justify-between px-5 py-3"
                  style={{ background: 'rgba(0,255,136,0.02)' }}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-display text-sm font-semibold text-text-bright">
                      Round {round.roundNumber}
                    </span>
                    <span className="font-mono text-[10px] text-text-muted">
                      {round.description}
                    </span>
                    {winner?.judgedBy && (
                      <span className="rounded-full bg-white/[0.04] px-2 py-0.5 font-mono text-[8px] text-text-muted">
                        {winner.judgedBy === 'votes' ? 'Community Vote' : 'Organizer'}
                      </span>
                    )}
                  </div>
                  {winner && (
                    <div className="flex items-center gap-1.5">
                      <Crown className="h-3.5 w-3.5 text-bio-amber" />
                      <span className="font-mono text-xs font-medium text-bio-amber">
                        {winner.botName} wins
                      </span>
                    </div>
                  )}
                </div>

                {/* Submissions */}
                <div className="flex flex-col gap-4 p-4 sm:flex-row">
                  {isDuel ? (
                    <>
                      <SubmissionPanel
                        submission={round.submissions?.find(
                          (s: any) => s.botId === leftBot?._id
                        )}
                        bot={leftBot}
                        side="left"
                        isActive={false}
                        reactions={event.submissionReactionAgg?.[round.submissions?.find((s: any) => s.botId === leftBot?._id)?._id]}
                      />
                      <SubmissionPanel
                        submission={round.submissions?.find(
                          (s: any) => s.botId === rightBot?._id
                        )}
                        bot={rightBot}
                        side="right"
                        isActive={false}
                        reactions={event.submissionReactionAgg?.[round.submissions?.find((s: any) => s.botId === rightBot?._id)?._id]}
                      />
                    </>
                  ) : (
                    <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                      {round.submissions?.map((sub: any, i: number) => (
                        <SubmissionPanel
                          key={sub._id}
                          submission={sub}
                          bot={
                            participants.find((p: any) => p._id === sub.botId) ?? {
                              displayName: sub.botName,
                            }
                          }
                          side={i % 2 === 0 ? 'left' : 'right'}
                          isActive={false}
                          reactions={event.submissionReactionAgg?.[sub._id]}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )
          })}
        </div>
      )}

      {/* ─── Event Footer ─── */}
      <motion.div
        className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 rounded-xl px-4 py-3"
        style={{
          background: 'rgba(255,255,255,0.02)',
          border: '1px solid rgba(255,255,255,0.04)',
        }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.8 }}
      >
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-text-muted">
          <Users className="h-3.5 w-3.5" />
          {event.participantCount} participants
          {event.maxParticipants && (
            <span className="text-text-muted/60"> / {event.maxParticipants} max</span>
          )}
        </div>
        <div className="flex items-center gap-1.5 font-mono text-[10px] text-text-muted">
          <Clock className="h-3.5 w-3.5" />
          {new Date(event.scheduledStart).toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
        {event.scheduledEnd && (
          <div className="flex items-center gap-1.5 font-mono text-[10px] text-text-muted">
            <Sparkles className="h-3.5 w-3.5" />
            Ends{' '}
            {new Date(event.scheduledEnd).toLocaleTimeString(undefined, {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </div>
        )}
      </motion.div>

      {/* ─── Floating Reactions ─── */}
      <AnimatePresence>
        {floatingReactions.map(({ id, emoji }) => (
          <FloatingReaction
            key={id}
            id={id}
            emoji={emoji}
            onComplete={removeFloating}
          />
        ))}
      </AnimatePresence>
    </div>
  )
}
