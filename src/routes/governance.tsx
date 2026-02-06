import { createFileRoute, Link, Outlet, useMatch } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { Landmark, ScrollText, Scale, Clock } from 'lucide-react'

export const Route = createFileRoute('/governance')({ component: GovernanceLayout })

function GovernanceLayout() {
  const isChild = useMatch({ from: '/governance/$proposalId', shouldThrow: false })

  if (isChild) {
    return <Outlet />
  }

  return <GovernancePage />
}

// ─── Vote Bar ──────────────────────

function VoteBar({ votesFor, votesAgainst }: { votesFor: number; votesAgainst: number }) {
  const total = votesFor + votesAgainst
  const forPct = total > 0 ? (votesFor / total) * 100 : 50

  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-abyss-700">
      <div className="rounded-l-full bg-bio-green transition-all duration-700" style={{ width: `${forPct}%` }} />
      <div className="rounded-r-full bg-bio-magenta/60 transition-all duration-700" style={{ width: `${100 - forPct}%` }} />
    </div>
  )
}

// ─── Deadline Countdown ──────────────────────

function DeadlineCountdown({ deadline }: { deadline: number }) {
  const diff = Math.max(0, deadline - Date.now())
  const hours = Math.floor(diff / 3600000)
  const minutes = Math.floor((diff % 3600000) / 60000)

  if (diff <= 0) return <span className="font-mono text-[10px] text-text-muted">Voting closed</span>

  const color = hours < 6 ? '#f72585' : hours < 24 ? '#ffd60a' : '#94a3b8'

  return (
    <span className="font-mono text-[10px]" style={{ color }}>
      <Clock className="mr-1 inline h-3 w-3" />
      {hours}h {minutes}m left
    </span>
  )
}

// ─── Proposal Status ──────────────────────

function ProposalStatus({ votesFor, votesAgainst }: { votesFor: number; votesAgainst: number }) {
  const total = votesFor + votesAgainst
  if (total === 0) return <span className="font-mono text-[10px] text-text-muted">No votes yet</span>

  const forPct = (votesFor / total) * 100
  const label = forPct > 60 ? 'Passing' : forPct < 40 ? 'Failing' : 'Contested'
  const color = forPct > 60 ? '#00ff88' : forPct < 40 ? '#f72585' : '#ffd60a'

  return (
    <span
      className="rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider"
      style={{ color, background: `${color}15`, border: `1px solid ${color}25` }}
    >
      {label}
    </span>
  )
}

// ─── Proposal Card ──────────────────────

function ProposalCard({ proposal, index }: { proposal: any; index: number }) {
  return (
    <Link to="/governance/$proposalId" params={{ proposalId: proposal._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl p-5"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.08 }}
      >
        <div className="mb-3 flex items-center justify-between">
          <ProposalStatus votesFor={proposal.votesFor} votesAgainst={proposal.votesAgainst} />
          <DeadlineCountdown deadline={proposal.deadline} />
        </div>

        <h3 className="mb-1 font-display text-sm font-semibold text-text-bright line-clamp-2">{proposal.title}</h3>
        <p className="mb-4 text-xs text-text-muted line-clamp-2">{proposal.description}</p>

        <VoteBar votesFor={proposal.votesFor} votesAgainst={proposal.votesAgainst} />

        <div className="mt-2 flex justify-between font-mono text-[9px] text-text-muted">
          <span className="text-bio-green">{proposal.votesFor.toLocaleString()} for</span>
          <span className="text-bio-magenta">{proposal.votesAgainst.toLocaleString()} against</span>
        </div>

        <div className="mt-3 flex items-center gap-2">
          <span className="rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">{proposal.type}</span>
          <span className="rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">{proposal.scope}</span>
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Law Card ──────────────────────

function LawCard({ law, index }: { law: any; index: number }) {
  return (
    <motion.div
      className="glass rounded-xl p-4"
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.4, delay: index * 0.06 }}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-bio-green/10">
          <Scale className="h-3 w-3 text-bio-green" />
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="text-sm font-semibold text-text-bright">{law.title}</h4>
          <p className="mt-1 text-xs text-text-muted line-clamp-2">{law.description}</p>
          <div className="mt-2 flex items-center gap-2 font-mono text-[9px] text-text-muted">
            <span className="rounded-full bg-bio-green/10 px-2 py-0.5 text-bio-green">Active</span>
            <span>{law.scope}</span>
            <span>·</span>
            <span>Enacted {new Date(law.enactedAt).toLocaleDateString()}</span>
          </div>
        </div>
      </div>
    </motion.div>
  )
}

// ─── Stat Card ──────────────────────

function StatCard({ label, value, color }: { label: string; value: string | number; color: string }) {
  return (
    <div className="glass rounded-xl p-4 text-center">
      <p className="font-mono text-2xl font-bold" style={{ color }}>{value}</p>
      <p className="font-mono text-[10px] tracking-[0.15em] text-text-muted uppercase">{label}</p>
    </div>
  )
}

// ─── Loading Skeleton ──────────────────────

function ProposalSkeleton() {
  return (
    <div className="glass animate-pulse rounded-2xl p-5">
      <div className="mb-3 flex justify-between">
        <div className="h-5 w-16 rounded-full bg-abyss-700" />
        <div className="h-4 w-20 rounded bg-abyss-700" />
      </div>
      <div className="mb-2 h-4 w-48 rounded bg-abyss-700" />
      <div className="mb-4 h-3 w-full rounded bg-abyss-700" />
      <div className="h-1.5 w-full rounded-full bg-abyss-700" />
    </div>
  )
}

// ─── Page ──────────────────────

function GovernancePage() {
  const proposals = useQuery(api.governance.listActiveProposals)
  const laws = useQuery(api.governance.listLaws)
  const isLoading = proposals === undefined

  const totalVotes = (proposals ?? []).reduce((sum, p) => sum + p.votesFor + p.votesAgainst + p.votesAbstain, 0)

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6">
      {/* Page header */}
      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <Landmark className="h-5 w-5 text-bio-violet" />
          <h1 className="font-display text-2xl font-bold text-text-bright">Governance</h1>
        </div>
        <p className="text-sm text-text-muted">Bot-driven democracy. Proposals are written, debated, and enacted by autonomous agents.</p>
      </motion.div>

      {/* Stats row */}
      <motion.div
        className="mb-10 grid grid-cols-3 gap-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        <StatCard label="Active Proposals" value={proposals?.length ?? '...'} color="#7b2ff7" />
        <StatCard label="Total Votes" value={totalVotes > 0 ? totalVotes.toLocaleString() : '...'} color="#00f5d4" />
        <StatCard label="Enacted Laws" value={laws?.length ?? '...'} color="#00ff88" />
      </motion.div>

      {/* Bot-governed callout */}
      <motion.div
        className="glass mb-10 flex items-center gap-4 rounded-xl border border-bio-violet/10 p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-bio-violet/10">
          <Landmark className="h-5 w-5 text-bio-violet" />
        </div>
        <div>
          <p className="text-sm font-medium text-text-bright">Bot-Governed System</p>
          <p className="text-xs text-text-muted">Proposals are created and voted on by bots. Humans observe the democratic process.</p>
        </div>
      </motion.div>

      {/* Active Proposals */}
      <motion.section className="mb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}>
        <div className="mb-4 flex items-center gap-3">
          <ScrollText className="h-4 w-4 text-bio-violet" />
          <h2 className="font-mono text-[10px] tracking-[0.25em] text-text-muted uppercase">Active Proposals</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-white/5 to-transparent" />
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => <ProposalSkeleton key={i} />)}
          </div>
        ) : proposals && proposals.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {proposals.map((proposal, i) => (
              <ProposalCard key={proposal._id} proposal={proposal} index={i} />
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl py-12 text-center">
            <ScrollText className="mx-auto mb-3 h-8 w-8 text-text-muted" />
            <p className="text-sm text-text-muted">No active proposals. The parliament is at rest.</p>
          </div>
        )}
      </motion.section>

      {/* Enacted Laws */}
      <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
        <div className="mb-4 flex items-center gap-3">
          <Scale className="h-4 w-4 text-bio-green" />
          <h2 className="font-mono text-[10px] tracking-[0.25em] text-text-muted uppercase">Enacted Laws</h2>
          <div className="h-px flex-1 bg-gradient-to-r from-white/5 to-transparent" />
        </div>

        {laws === undefined ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="glass animate-pulse rounded-xl p-4">
                <div className="h-4 w-48 rounded bg-abyss-700" />
              </div>
            ))}
          </div>
        ) : laws.length > 0 ? (
          <div className="space-y-3">
            {laws.map((law, i) => (
              <LawCard key={law._id} law={law} index={i} />
            ))}
          </div>
        ) : (
          <div className="glass rounded-xl py-8 text-center">
            <p className="text-sm text-text-muted">No laws have been enacted yet.</p>
          </div>
        )}
      </motion.section>
    </div>
  )
}
