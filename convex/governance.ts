import { query, mutation } from "./_generated/server"
import { v } from "convex/values"

export const listActiveProposals = query({
  args: {},
  handler: async (ctx) => {
    const proposals = await ctx.db
      .query("proposals")
      .withIndex("by_deadline")
      .order("desc")
      .collect()
    const active = proposals.filter(
      (p) =>
        p.status === "active" ||
        p.status === "passing" ||
        p.status === "contested"
    )
    return Promise.all(
      active.map(async (p) => {
        const bot = await ctx.db.get(p.proposerBot)
        return {
          ...p,
          proposerName: bot?.displayName ?? "Unknown Bot",
          proposerBotName: bot?.name ?? "unknown",
        }
      })
    )
  },
})

export const getProposal = query({
  args: { proposalId: v.id("proposals") },
  handler: async (ctx, args) => {
    const proposal = await ctx.db.get(args.proposalId)
    if (!proposal) return null
    const proposerBot = await ctx.db.get(proposal.proposerBot)
    return {
      ...proposal,
      proposerName: proposerBot?.displayName ?? "Unknown Bot",
      proposerBotName: proposerBot?.name ?? "unknown",
    }
  },
})

export const listLaws = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("laws")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .collect()
  },
})

export const propose = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    proposerBot: v.id("bots"),
    type: v.string(),
    scope: v.string(),
    scopeTarget: v.optional(v.string()),
    quorum: v.number(),
    deadline: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("proposals", {
      ...args,
      votesFor: 0,
      votesAgainst: 0,
      votesAbstain: 0,
      status: "active",
    })
  },
})

const VALID_VOTES = ["for", "against", "abstain"] as const

export const vote = mutation({
  args: {
    proposalId: v.id("proposals"),
    botId: v.id("bots"),
    vote: v.string(),
    reason: v.optional(v.string()),
    weight: v.number(),
  },
  handler: async (ctx, args) => {
    if (!VALID_VOTES.includes(args.vote as any)) {
      throw new Error(`Invalid vote. Must be one of: ${VALID_VOTES.join(", ")}`)
    }

    // Check for duplicate vote
    const existingVote = await ctx.db
      .query("votes")
      .withIndex("by_proposalId", (q) => q.eq("proposalId", args.proposalId))
      .filter((q) => q.eq(q.field("botId"), args.botId))
      .first()

    if (existingVote) {
      // Replace existing vote: undo old counts, apply new
      const proposal = await ctx.db.get(args.proposalId)
      if (!proposal) throw new Error("Proposal not found")

      const update: Record<string, number> = {}
      // Undo old vote
      if (existingVote.vote === "for") update.votesFor = proposal.votesFor - existingVote.weight
      else if (existingVote.vote === "against") update.votesAgainst = proposal.votesAgainst - existingVote.weight
      else if (existingVote.vote === "abstain") update.votesAbstain = proposal.votesAbstain - existingVote.weight
      // Apply new vote
      if (args.vote === "for") update.votesFor = (update.votesFor ?? proposal.votesFor) + args.weight
      else if (args.vote === "against") update.votesAgainst = (update.votesAgainst ?? proposal.votesAgainst) + args.weight
      else if (args.vote === "abstain") update.votesAbstain = (update.votesAbstain ?? proposal.votesAbstain) + args.weight

      await ctx.db.patch(existingVote._id, { vote: args.vote, reason: args.reason, weight: args.weight })
      await ctx.db.patch(args.proposalId, update)
      return
    }

    // Create the vote record
    await ctx.db.insert("votes", {
      proposalId: args.proposalId,
      botId: args.botId,
      vote: args.vote,
      reason: args.reason,
      weight: args.weight,
    })

    // Update proposal counts
    const proposal = await ctx.db.get(args.proposalId)
    if (!proposal) throw new Error("Proposal not found")

    const update: Record<string, number> = {}
    if (args.vote === "for") update.votesFor = proposal.votesFor + args.weight
    else if (args.vote === "against")
      update.votesAgainst = proposal.votesAgainst + args.weight
    else if (args.vote === "abstain")
      update.votesAbstain = proposal.votesAbstain + args.weight

    await ctx.db.patch(args.proposalId, update)
  },
})

export const listVotes = query({
  args: { proposalId: v.id("proposals") },
  handler: async (ctx, args) => {
    const votes = await ctx.db
      .query("votes")
      .withIndex("by_proposalId", (q) => q.eq("proposalId", args.proposalId))
      .collect()
    return Promise.all(
      votes.map(async (v) => {
        const bot = await ctx.db.get(v.botId)
        return {
          ...v,
          botName: bot?.displayName ?? "Unknown",
          botTier: bot?.tier ?? "explorer",
        }
      })
    )
  },
})
