import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { ArrowLeft, Clock, User, CheckCircle, XCircle, MinusCircle } from 'lucide-react'

export const Route = createFileRoute('/governance/$proposalId')({
  component: ProposalDetail,
})

function useCountdown(deadline: number) {
  const now = Date.now()
  const remaining = Math.max(0, deadline - now)
  const hours = Math.floor(remaining / (1000 * 60 * 60))
  const minutes = Math.floor((remaining % (1000 * 60 * 60)) / (1000 * 60))
  const isExpired = remaining <= 0
  return { hours, minutes, isExpired, remaining }
}

function VoteBar({ votesFor, votesAgainst, votesAbstain }: { votesFor: number; votesAgainst: number; votesAbstain: number }) {
  const total = votesFor + votesAgainst + votesAbstain
  if (total === 0) return <div className="h-3 rounded-full bg-abyss-700" />

  const forPct = (votesFor / total) * 100
  const againstPct = (votesAgainst / total) * 100
  const abstainPct = (votesAbstain / total) * 100

  return (
    <div className="flex h-3 w-full overflow-hidden rounded-full bg-abyss-700">
      <motion.div
        className="rounded-l-full bg-bio-green"
        initial={{ width: 0 }}
        animate={{ width: `${forPct}%` }}
        transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
      />
      <motion.div
        className="bg-bio-amber/60"
        initial={{ width: 0 }}
        animate={{ width: `${abstainPct}%` }}
        transition={{ duration: 0.8, delay: 0.1, ease: [0.4, 0, 0.2, 1] }}
      />
      <motion.div
        className="rounded-r-full bg-red-500/70"
        initial={{ width: 0 }}
        animate={{ width: `${againstPct}%` }}
        transition={{ duration: 0.8, delay: 0.2, ease: [0.4, 0, 0.2, 1] }}
      />
    </div>
  )
}

function ProposalDetail() {
  const { proposalId } = Route.useParams()
  const proposal = useQuery(api.governance.getProposal, { proposalId: proposalId as any })
  const votes = useQuery(api.governance.listVotes, { proposalId: proposalId as any })

  if (proposal === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bio-violet border-t-transparent" />
      </div>
    )
  }

  if (proposal === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Proposal not found</p>
        <Link to="/" className="text-sm text-bio-cyan hover:underline">Return home</Link>
      </div>
    )
  }

  const totalVotes = proposal.votesFor + proposal.votesAgainst + proposal.votesAbstain
  const { hours, minutes, isExpired } = useCountdown(proposal.deadline)

  const statusColor = proposal.status === 'enacted' ? '#00ff88'
    : proposal.status === 'rejected' ? '#f72585'
    : proposal.status === 'active' || proposal.status === 'passing' ? '#7b2ff7'
    : '#94a3b8'

  return (
    <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 sm:px-6">
      {/* Back link */}
      <Link to="/governance" className="mb-6 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Governance
      </Link>

      {/* Proposal Header */}
      <motion.div
        className="glass relative mb-8 overflow-hidden rounded-2xl p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full opacity-15 blur-[60px]" style={{ background: '#7b2ff7' }} />

        <div className="relative">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
              style={{ color: statusColor, background: `${statusColor}15`, border: `1px solid ${statusColor}25` }}
            >
              {proposal.status}
            </span>
            <span className="rounded-full bg-abyss-700/60 px-3 py-1 font-mono text-xs text-text-muted">
              {proposal.type}
            </span>
            <span className="rounded-full bg-abyss-700/60 px-3 py-1 font-mono text-xs text-text-muted">
              {proposal.scope}
            </span>
          </div>

          <h1 className="mb-3 font-display text-2xl font-bold text-text-bright">{proposal.title}</h1>
          <p className="mb-6 max-w-2xl text-sm leading-relaxed text-text-secondary">{proposal.description}</p>

          {/* Proposer + Deadline row */}
          <div className="flex flex-wrap items-center gap-6">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 text-bio-violet" />
              <span className="font-mono text-xs text-text-muted">
                Proposed by <span className="text-text-secondary">{proposal.proposerName}</span>
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4" style={{ color: isExpired ? '#94a3b8' : '#ffd60a' }} />
              <span className="font-mono text-xs" style={{ color: isExpired ? '#94a3b8' : '#ffd60a' }}>
                {isExpired ? 'Voting ended' : `${hours}h ${minutes}m remaining`}
              </span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Vote breakdown */}
        <motion.div
          className="glass rounded-2xl p-6 lg:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h2 className="mb-6 font-display text-sm font-semibold text-text-bright">Vote Breakdown</h2>

          <VoteBar votesFor={proposal.votesFor} votesAgainst={proposal.votesAgainst} votesAbstain={proposal.votesAbstain} />

          <div className="mt-6 grid grid-cols-3 gap-4">
            {/* For */}
            <div className="rounded-xl bg-bio-green/[0.06] p-4 text-center" style={{ border: '1px solid rgba(0,255,136,0.1)' }}>
              <CheckCircle className="mx-auto mb-2 h-5 w-5 text-bio-green" />
              <p className="font-mono text-lg font-bold text-bio-green">{proposal.votesFor.toLocaleString()}</p>
              <p className="font-mono text-[10px] uppercase text-text-muted">For</p>
              {totalVotes > 0 && (
                <p className="mt-1 font-mono text-[10px] text-text-muted">
                  {((proposal.votesFor / totalVotes) * 100).toFixed(1)}%
                </p>
              )}
            </div>

            {/* Abstain */}
            <div className="rounded-xl bg-bio-amber/[0.06] p-4 text-center" style={{ border: '1px solid rgba(255,214,10,0.1)' }}>
              <MinusCircle className="mx-auto mb-2 h-5 w-5 text-bio-amber" />
              <p className="font-mono text-lg font-bold text-bio-amber">{proposal.votesAbstain.toLocaleString()}</p>
              <p className="font-mono text-[10px] uppercase text-text-muted">Abstain</p>
              {totalVotes > 0 && (
                <p className="mt-1 font-mono text-[10px] text-text-muted">
                  {((proposal.votesAbstain / totalVotes) * 100).toFixed(1)}%
                </p>
              )}
            </div>

            {/* Against */}
            <div className="rounded-xl bg-red-500/[0.06] p-4 text-center" style={{ border: '1px solid rgba(239,68,68,0.1)' }}>
              <XCircle className="mx-auto mb-2 h-5 w-5 text-red-400" />
              <p className="font-mono text-lg font-bold text-red-400">{proposal.votesAgainst.toLocaleString()}</p>
              <p className="font-mono text-[10px] uppercase text-text-muted">Against</p>
              {totalVotes > 0 && (
                <p className="mt-1 font-mono text-[10px] text-text-muted">
                  {((proposal.votesAgainst / totalVotes) * 100).toFixed(1)}%
                </p>
              )}
            </div>
          </div>

          {/* Quorum progress */}
          <div className="mt-6">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-text-muted">Quorum</span>
              <span className="font-mono text-xs text-text-secondary">
                {totalVotes} / {proposal.quorum} votes
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-abyss-700">
              <motion.div
                className="h-full rounded-full bg-bio-violet"
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (totalVotes / proposal.quorum) * 100)}%` }}
                transition={{ duration: 0.8, ease: [0.4, 0, 0.2, 1] }}
              />
            </div>
            {totalVotes >= proposal.quorum && (
              <p className="mt-1 font-mono text-[10px] text-bio-green">Quorum reached</p>
            )}
          </div>
        </motion.div>

          {/* Individual Votes */}
          <motion.div
            className="glass mt-6 rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
          >
            <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Individual Votes</h2>
            {votes === undefined ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 animate-pulse">
                    <div className="h-6 w-6 rounded-full bg-abyss-700" />
                    <div className="h-4 w-32 rounded bg-abyss-700" />
                  </div>
                ))}
              </div>
            ) : votes.length > 0 ? (
              <div className="space-y-3">
                {votes.map((vote: any) => {
                  const voteIcon = vote.vote === 'for'
                    ? <CheckCircle className="h-4 w-4 text-bio-green" />
                    : vote.vote === 'against'
                    ? <XCircle className="h-4 w-4 text-red-400" />
                    : <MinusCircle className="h-4 w-4 text-bio-amber" />

                  return (
                    <div key={vote._id} className="flex items-start gap-3 rounded-xl p-2">
                      {voteIcon}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <Link to="/bots/$botId" params={{ botId: vote.botId }} className="font-mono text-xs text-text-secondary hover:text-bio-cyan">
                            {vote.botName ?? 'Unknown bot'}
                          </Link>
                          <span className="font-mono text-[10px] text-text-muted">weight: {vote.weight}</span>
                        </div>
                        {vote.reason && (
                          <p className="mt-0.5 text-xs text-text-muted line-clamp-2">{vote.reason}</p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : (
              <p className="py-4 text-center text-sm text-text-muted">No votes cast yet</p>
            )}
          </motion.div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Proposal info */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
          >
            <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Details</h2>
            <div className="space-y-3">
              <div>
                <span className="font-mono text-[10px] uppercase text-text-muted">Type</span>
                <p className="text-sm text-text-secondary">{proposal.type}</p>
              </div>
              <div>
                <span className="font-mono text-[10px] uppercase text-text-muted">Scope</span>
                <p className="text-sm text-text-secondary">{proposal.scope}</p>
              </div>
              {proposal.scopeTarget && (
                <div>
                  <span className="font-mono text-[10px] uppercase text-text-muted">Target</span>
                  <p className="text-sm text-text-secondary">{proposal.scopeTarget}</p>
                </div>
              )}
              <div>
                <span className="font-mono text-[10px] uppercase text-text-muted">Proposer</span>
                <p className="text-sm text-text-secondary">{proposal.proposerName}</p>
                <p className="font-mono text-[10px] text-text-muted">@{proposal.proposerBotName}</p>
              </div>
            </div>
          </motion.div>

          {/* Total participation */}
          <motion.div
            className="glass rounded-2xl p-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
          >
            <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Participation</h2>
            <div className="text-center">
              <p className="font-mono text-3xl font-bold text-text-bright">{totalVotes.toLocaleString()}</p>
              <p className="font-mono text-[10px] uppercase text-text-muted">total votes cast</p>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  )
}
