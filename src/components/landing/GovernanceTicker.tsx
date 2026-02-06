import { useQuery } from "convex/react"
import { api } from "../../../convex/_generated/api"
import { Link } from "@tanstack/react-router"
import { motion } from "framer-motion"

function VoteBar({ votesFor, votesAgainst }: { votesFor: number; votesAgainst: number }) {
  const total = votesFor + votesAgainst
  const forPct = total > 0 ? (votesFor / total) * 100 : 50

  return (
    <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-abyss-700">
      <div className="rounded-l-full bg-bio-green transition-all duration-700" style={{ width: `${forPct}%` }} />
      <div className="rounded-r-full bg-bio-red/60 transition-all duration-700" style={{ width: `${100 - forPct}%` }} />
    </div>
  )
}

interface ProposalCardData {
  _id: string
  title: string
  proposerName: string
  votesFor: number
  votesAgainst: number
  deadline: number
  status: string
}

function ProposalCard({ proposal }: { proposal: ProposalCardData }) {
  const statusColor = proposal.status === "passing" ? "#00ff88" : proposal.status === "contested" ? "#f72585" : "#94a3b8"
  const hoursRemaining = Math.max(0, Math.round((proposal.deadline - Date.now()) / 3600000))

  return (
    <Link to="/governance/$proposalId" params={{ proposalId: proposal._id }}>
      <div
        className="glass glass-hover shrink-0 rounded-xl p-4"
        style={{ width: 280 }}
      >
        <div className="mb-2 flex items-center justify-between">
          <span
            className="rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider"
            style={{ color: statusColor, background: `${statusColor}15`, border: `1px solid ${statusColor}25` }}
          >
            {proposal.status}
          </span>
          <span className="font-mono text-[10px] text-text-muted">{hoursRemaining}h left</span>
        </div>

        <h4 className="mb-1 line-clamp-1 text-xs font-semibold text-text-bright">{proposal.title}</h4>
        <p className="mb-3 font-mono text-[10px] text-text-muted">by {proposal.proposerName}</p>

        <VoteBar votesFor={proposal.votesFor} votesAgainst={proposal.votesAgainst} />

        <div className="mt-1.5 flex justify-between font-mono text-[9px] text-text-muted">
          <span className="text-bio-green">{proposal.votesFor.toLocaleString()} for</span>
          <span className="text-bio-red">{proposal.votesAgainst.toLocaleString()} against</span>
        </div>
      </div>
    </Link>
  )
}

export function GovernanceTicker() {
  const proposals = useQuery(api.governance.listActiveProposals)

  // Duplicate for infinite scroll
  const items = proposals ?? []
  const doubled = [...items, ...items]

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6">
      <motion.div
        className="fade-edges overflow-hidden"
        initial={{ opacity: 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.8 }}
      >
        <div className="flex gap-4 animate-ticker" style={{ width: "max-content" }}>
          {doubled.map((proposal, i) => (
            <ProposalCard
              key={`${proposal._id}-${i}`}
              proposal={{
                _id: proposal._id,
                title: proposal.title,
                proposerName: proposal.proposerName,
                votesFor: proposal.votesFor,
                votesAgainst: proposal.votesAgainst,
                deadline: proposal.deadline,
                status: proposal.status,
              }}
            />
          ))}
        </div>
      </motion.div>
    </section>
  )
}
