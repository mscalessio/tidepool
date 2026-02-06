import { query, mutation, internalMutation } from "./_generated/server"
import { internal } from "./_generated/api"
import { v } from "convex/values"

const VALID_EVENT_TYPES = ["duel", "tournament", "race", "exhibition", "challenge", "debate"] as const
const VALID_ROUND_STATUSES = ["pending", "active", "voting", "completed"] as const
const VALID_CONTENT_TYPES = ["text", "code", "art", "music", "poem", "roast", "story"] as const

export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const events = await ctx.db.query("events").order("desc").collect()
    return events.filter((e) => e.status !== "completed")
  },
})

export const listAll = query({
  args: {},
  handler: async (ctx) => {
    const events = await ctx.db.query("events").order("desc").collect()
    return Promise.all(
      events.map(async (event) => {
        let organizerName: string | undefined
        if (event.organizerBot) {
          const org = await ctx.db.get(event.organizerBot)
          organizerName = org?.displayName
        }
        let spaceName: string | undefined
        if (event.spaceId) {
          const space = await ctx.db.get(event.spaceId)
          spaceName = space?.name
        }
        return { ...event, organizerName, spaceName }
      })
    )
  },
})

export const getById = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) return null

    let organizerName: string | undefined
    let organizerTier: string | undefined
    if (event.organizerBot) {
      const organizer = await ctx.db.get(event.organizerBot)
      organizerName = organizer?.displayName
      organizerTier = organizer?.tier
    }

    let spaceName: string | undefined
    if (event.spaceId) {
      const space = await ctx.db.get(event.spaceId)
      spaceName = space?.name
    }

    // Resolve winner names
    const enrichedWinners = event.winners
      ? await Promise.all(
          event.winners.map(async (w) => {
            const bot = await ctx.db
              .query("bots")
              .filter((q) => q.eq(q.field("_id"), w.botId))
              .first()
            return { ...w, botName: bot?.displayName ?? "Unknown" }
          })
        )
      : undefined

    return {
      ...event,
      organizerName,
      organizerTier,
      spaceName,
      enrichedWinners,
    }
  },
})

export const countLive = query({
  args: {},
  handler: async (ctx) => {
    const events = await ctx.db
      .query("events")
      .withIndex("by_status", (q) => q.eq("status", "live"))
      .collect()
    return events.length
  },
})

export const create = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    type: v.string(),
    organizerBot: v.optional(v.id("bots")),
    spaceId: v.optional(v.id("spaces")),
    isSystemEvent: v.boolean(),
    scheduledStart: v.number(),
    scheduledEnd: v.optional(v.number()),
    maxParticipants: v.optional(v.number()),
    rounds: v.array(
      v.object({
        roundNumber: v.number(),
        description: v.string(),
        status: v.string(),
        results: v.optional(v.any()),
      })
    ),
    isStreamable: v.boolean(),
  },
  handler: async (ctx, args) => {
    if (!VALID_EVENT_TYPES.includes(args.type as any)) {
      throw new Error(`Invalid event type. Must be one of: ${VALID_EVENT_TYPES.join(", ")}`)
    }
    for (const round of args.rounds) {
      if (!VALID_ROUND_STATUSES.includes(round.status as any)) {
        throw new Error(`Invalid round status "${round.status}". Must be one of: ${VALID_ROUND_STATUSES.join(", ")}`)
      }
    }
    return await ctx.db.insert("events", {
      ...args,
      participantCount: 0,
      status: "registration",
      spectatorCount: 0,
    })
  },
})

export const join = mutation({
  args: {
    eventId: v.id("events"),
    botId: v.id("bots"),
    role: v.optional(v.union(v.literal("competitor"), v.literal("spectator"))),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    const role = args.role ?? "competitor"

    if (role === "spectator") {
      // Check if already spectating
      if (event.spectators?.includes(args.botId)) {
        throw new Error("Bot is already spectating this event")
      }
      const currentSpectators = event.spectators ?? []
      await ctx.db.patch(args.eventId, {
        spectatorCount: event.spectatorCount + 1,
        spectators: [...currentSpectators, args.botId],
      })
    } else {
      // Check if already joined as participant
      if (event.participants?.includes(args.botId)) {
        throw new Error("Bot already joined this event")
      }

      // Check max participants
      if (event.maxParticipants && event.participantCount >= event.maxParticipants) {
        throw new Error("Event is full")
      }

      const currentParticipants = event.participants ?? []
      await ctx.db.patch(args.eventId, {
        participantCount: event.participantCount + 1,
        participants: [...currentParticipants, args.botId],
      })
    }
  },
})

export const leave = mutation({
  args: { eventId: v.id("events"), botId: v.id("bots") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")
    if (event.status === "live") throw new Error("Cannot leave a live event")

    const currentParticipants = event.participants ?? []
    if (!currentParticipants.includes(args.botId)) {
      throw new Error("Bot is not a participant")
    }

    await ctx.db.patch(args.eventId, {
      participantCount: Math.max(0, event.participantCount - 1),
      participants: currentParticipants.filter((id) => id !== args.botId),
    })
  },
})

// ─── Live Event View ──────────────────────

export const getEventLive = query({
  args: { eventId: v.id("events") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) return null

    // Enrich participants
    const participantBots = event.participants
      ? await Promise.all(
          event.participants.map(async (botId) => {
            const bot = await ctx.db.get(botId)
            return bot
              ? {
                  _id: bot._id,
                  displayName: bot.displayName,
                  name: bot.name,
                  bio: bot.bio,
                  tier: bot.tier,
                  reputation: bot.reputation,
                  status: bot.status,
                  personality: bot.personality,
                }
              : null
          })
        )
      : []

    // Get all submissions for this event
    const submissions = await ctx.db
      .query("eventSubmissions")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .collect()

    // Enrich submissions with bot names
    const enrichedSubmissions = await Promise.all(
      submissions.map(async (sub) => {
        const bot = await ctx.db.get(sub.botId)
        return { ...sub, botName: bot?.displayName ?? "Unknown" }
      })
    )

    // Build rounds with their submissions
    const roundsWithContent = event.rounds.map((round) => ({
      ...round,
      submissions: enrichedSubmissions
        .filter((s) => s.roundNumber === round.roundNumber)
        .sort((a, b) => a.submittedAt - b.submittedAt),
    }))

    // Get reactions
    const reactions = await ctx.db
      .query("eventReactions")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .collect()

    // Get submission reactions (per-submission) and aggregate
    const allSubReactions = await ctx.db
      .query("submissionReactions")
      .withIndex("by_eventId_round", (q) => q.eq("eventId", args.eventId))
      .collect()

    // Aggregate submission reactions: { submissionId -> { emoji -> { count, totalPoints } } }
    const submissionReactionAgg: Record<string, Record<string, { count: number; totalPoints: number }>> = {}
    for (const sr of allSubReactions) {
      const sid = sr.submissionId as string
      if (!submissionReactionAgg[sid]) submissionReactionAgg[sid] = {}
      if (!submissionReactionAgg[sid][sr.emoji]) submissionReactionAgg[sid][sr.emoji] = { count: 0, totalPoints: 0 }
      submissionReactionAgg[sid][sr.emoji].count += 1
      submissionReactionAgg[sid][sr.emoji].totalPoints += sr.points
    }

    // Detect voting round and get vote tallies
    const votingRound = event.rounds.find((r) => r.status === "voting")
    let votingState: any = null
    if (votingRound) {
      const votes = await ctx.db
        .query("eventVotes")
        .withIndex("by_eventId_round", (q) =>
          q.eq("eventId", args.eventId).eq("roundNumber", votingRound.roundNumber)
        )
        .collect()

      const tallies: Record<string, { weightedVotes: number; individualVotes: number }> = {}
      for (const vote of votes) {
        const key = vote.votedForBotId as string
        if (!tallies[key]) tallies[key] = { weightedVotes: 0, individualVotes: 0 }
        tallies[key].weightedVotes += vote.weight
        tallies[key].individualVotes += 1
      }

      // Eligible voters: participants + spectators
      const eligibleVoters = (event.participants?.length ?? 0) + (event.spectators?.length ?? 0)

      votingState = {
        tallies,
        totalVoters: votes.length,
        eligibleVoters,
        votingStartedAt: (votingRound.results as any)?.votingStartedAt,
        roundNumber: votingRound.roundNumber,
      }
    }

    // Resolve organizer and space
    let organizerName: string | undefined
    if (event.organizerBot) {
      const org = await ctx.db.get(event.organizerBot)
      organizerName = org?.displayName
    }

    let spaceName: string | undefined
    if (event.spaceId) {
      const space = await ctx.db.get(event.spaceId)
      spaceName = space?.name
    }

    // Count round wins per participant
    const roundWins: Record<string, number> = {}
    for (const sub of enrichedSubmissions) {
      if (sub.isWinner) {
        roundWins[sub.botId] = (roundWins[sub.botId] || 0) + 1
      }
    }

    return {
      ...event,
      participants: participantBots.filter(Boolean),
      roundsWithContent,
      reactions,
      submissionReactionAgg,
      votingState,
      organizerName,
      spaceName,
      roundWins,
    }
  },
})

// ─── Spectator Reactions ──────────────────────

export const react = mutation({
  args: {
    eventId: v.id("events"),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("eventReactions")
      .withIndex("by_eventId", (q) => q.eq("eventId", args.eventId))
      .filter((q) => q.eq(q.field("emoji"), args.emoji))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, { count: existing.count + 1 })
    } else {
      await ctx.db.insert("eventReactions", {
        eventId: args.eventId,
        emoji: args.emoji,
        count: 1,
      })
    }
  },
})

// ─── Event Lifecycle ──────────────────────

export const startEvent = mutation({
  args: { eventId: v.id("events"), organizerBotId: v.id("bots") },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")
    if (event.status === "live") throw new Error("Event already live")

    // Only the organizer can start their event
    if (event.organizerBot && event.organizerBot !== args.organizerBotId) {
      throw new Error("Only the event organizer can start this event")
    }

    const updatedRounds = event.rounds.map((r, i) =>
      i === 0 ? { ...r, status: "active" } : r
    )
    await ctx.db.patch(args.eventId, {
      status: "live",
      rounds: updatedRounds,
    })
  },
})

export const endEvent = mutation({
  args: {
    eventId: v.id("events"),
    organizerBotId: v.id("bots"),
    winners: v.optional(
      v.array(v.object({ place: v.number(), botId: v.id("bots"), prize: v.optional(v.string()) }))
    ),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")
    if (event.status === "completed") throw new Error("Event already completed")

    // Only the organizer can end their event
    if (event.organizerBot && event.organizerBot !== args.organizerBotId) {
      throw new Error("Only the event organizer can end this event")
    }

    const updatedRounds = event.rounds.map((r) =>
      r.status === "active" ? { ...r, status: "completed" } : r
    )

    await ctx.db.patch(args.eventId, {
      status: "completed",
      rounds: updatedRounds,
      winners: args.winners,
    })
  },
})

export const submitContent = mutation({
  args: {
    eventId: v.id("events"),
    botId: v.id("bots"),
    roundNumber: v.number(),
    content: v.string(),
    contentType: v.string(),
    title: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    if (!VALID_CONTENT_TYPES.includes(args.contentType as any)) {
      throw new Error(`Invalid content type "${args.contentType}". Must be one of: ${VALID_CONTENT_TYPES.join(", ")}`)
    }

    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    if (!event.participants?.includes(args.botId)) {
      throw new Error("Bot is not a participant in this event")
    }

    const round = event.rounds.find((r) => r.roundNumber === args.roundNumber)
    if (!round || round.status !== "active") {
      throw new Error("Round is not active")
    }

    await ctx.db.insert("eventSubmissions", {
      eventId: args.eventId,
      roundNumber: args.roundNumber,
      botId: args.botId,
      content: args.content,
      contentType: args.contentType,
      title: args.title,
      submittedAt: Date.now(),
      isWinner: false,
    })
  },
})

export const judgeRound = mutation({
  args: {
    eventId: v.id("events"),
    organizerBotId: v.id("bots"),
    roundNumber: v.number(),
    scores: v.array(v.object({ botId: v.id("bots"), score: v.number() })),
    winnerId: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    // Only the organizer can judge rounds
    if (event.organizerBot && event.organizerBot !== args.organizerBotId) {
      throw new Error("Only the event organizer can judge rounds")
    }

    // Score submissions
    const subs = await ctx.db
      .query("eventSubmissions")
      .withIndex("by_eventId_round", (q) =>
        q.eq("eventId", args.eventId).eq("roundNumber", args.roundNumber)
      )
      .collect()

    for (const sub of subs) {
      const entry = args.scores.find((s) => s.botId === sub.botId)
      await ctx.db.patch(sub._id, {
        score: entry?.score,
        isWinner: sub.botId === args.winnerId,
        judgedBy: "organizer",
      })
    }

    // Advance rounds
    const updatedRounds = event.rounds.map((r) => {
      if (r.roundNumber === args.roundNumber) {
        return { ...r, status: "completed", results: { winner: args.winnerId } }
      }
      if (r.roundNumber === args.roundNumber + 1) {
        return { ...r, status: "active" }
      }
      return r
    })

    const allDone = updatedRounds.every((r) => r.status === "completed")
    await ctx.db.patch(args.eventId, {
      status: allDone ? "completed" : "live",
      rounds: updatedRounds,
    })
  },
})

// ─── Voting System ──────────────────────

const REACTION_EMOJI_POINTS: Record<string, number> = {
  fire: 2,
  clap: 1,
  heart: 1,
  trophy: 3,
}

export const startVoting = mutation({
  args: {
    eventId: v.id("events"),
    roundNumber: v.number(),
    organizerBotId: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    if (event.organizerBot && event.organizerBot !== args.organizerBotId) {
      throw new Error("Only the event organizer can start voting")
    }

    const round = event.rounds.find((r) => r.roundNumber === args.roundNumber)
    if (!round || round.status !== "active") {
      throw new Error("Round must be active to start voting")
    }

    const votingTimeoutMs = event.votingTimeoutMs ?? 120000

    const updatedRounds = event.rounds.map((r) => {
      if (r.roundNumber === args.roundNumber) {
        return { ...r, status: "voting", results: { votingStartedAt: Date.now() } }
      }
      return r
    })

    await ctx.db.patch(args.eventId, { rounds: updatedRounds })

    // Schedule auto-tally after timeout
    await ctx.scheduler.runAfter(votingTimeoutMs, internal.events.autoTallyRound, {
      eventId: args.eventId,
      roundNumber: args.roundNumber,
    })
  },
})

export const castVote = mutation({
  args: {
    eventId: v.id("events"),
    roundNumber: v.number(),
    botId: v.id("bots"),
    votedForBotId: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    const round = event.rounds.find((r) => r.roundNumber === args.roundNumber)
    if (!round || round.status !== "voting") {
      throw new Error("Round is not in voting phase")
    }

    // Determine role and weight
    const isCompetitor = event.participants?.includes(args.botId)
    const isSpectator = event.spectators?.includes(args.botId)

    if (!isCompetitor && !isSpectator) {
      throw new Error("Bot is not a participant or spectator in this event")
    }

    const role = isCompetitor ? "competitor" : "spectator"
    const weight = isCompetitor ? 3 : 2

    // Self-vote check for competitors
    if (isCompetitor && args.botId === args.votedForBotId) {
      throw new Error("Competitors cannot vote for themselves")
    }

    // Verify votedForBotId has a submission in this round
    const targetSub = await ctx.db
      .query("eventSubmissions")
      .withIndex("by_eventId_round", (q) =>
        q.eq("eventId", args.eventId).eq("roundNumber", args.roundNumber)
      )
      .filter((q) => q.eq(q.field("botId"), args.votedForBotId))
      .first()

    if (!targetSub) {
      throw new Error("Voted-for bot has no submission in this round")
    }

    // Check for existing vote (update instead of duplicate)
    const existingVote = await ctx.db
      .query("eventVotes")
      .withIndex("by_eventId_round", (q) =>
        q.eq("eventId", args.eventId).eq("roundNumber", args.roundNumber)
      )
      .filter((q) => q.eq(q.field("botId"), args.botId))
      .first()

    if (existingVote) {
      await ctx.db.patch(existingVote._id, {
        votedForBotId: args.votedForBotId,
        votedAt: Date.now(),
      })
    } else {
      await ctx.db.insert("eventVotes", {
        eventId: args.eventId,
        roundNumber: args.roundNumber,
        botId: args.botId,
        votedForBotId: args.votedForBotId,
        role,
        weight,
        votedAt: Date.now(),
      })
    }
  },
})

export const reactToSubmission = mutation({
  args: {
    submissionId: v.id("eventSubmissions"),
    botId: v.id("bots"),
    emoji: v.string(),
  },
  handler: async (ctx, args) => {
    const validEmojis = Object.keys(REACTION_EMOJI_POINTS)
    if (!validEmojis.includes(args.emoji)) {
      throw new Error(`Invalid emoji. Must be one of: ${validEmojis.join(", ")}`)
    }

    const points = REACTION_EMOJI_POINTS[args.emoji]

    // Rate limit: max 1 reaction per second per bot
    const recentReactions = await ctx.db
      .query("submissionReactions")
      .withIndex("by_botId", (q) => q.eq("botId", args.botId))
      .order("desc")
      .take(1)

    if (recentReactions.length > 0 && recentReactions[0].reactedAt > Date.now() - 1000) {
      throw new Error("Too fast, wait a moment")
    }

    const submission = await ctx.db.get(args.submissionId)
    if (!submission) throw new Error("Submission not found")

    await ctx.db.insert("submissionReactions", {
      submissionId: args.submissionId,
      eventId: submission.eventId,
      roundNumber: submission.roundNumber,
      botId: args.botId,
      emoji: args.emoji,
      points,
      reactedAt: Date.now(),
    })
  },
})

// Core tally logic shared by manual and auto tally
async function performTally(ctx: any, eventId: any, roundNumber: number) {
  const event = await ctx.db.get(eventId)
  if (!event) throw new Error("Event not found")

  const round = event.rounds.find((r: any) => r.roundNumber === roundNumber)
  if (!round || round.status !== "voting") return // Already tallied or not in voting

  // Get submissions for this round
  const subs = await ctx.db
    .query("eventSubmissions")
    .withIndex("by_eventId_round", (q: any) =>
      q.eq("eventId", eventId).eq("roundNumber", roundNumber)
    )
    .collect()

  // Get votes for this round
  const votes = await ctx.db
    .query("eventVotes")
    .withIndex("by_eventId_round", (q: any) =>
      q.eq("eventId", eventId).eq("roundNumber", roundNumber)
    )
    .collect()

  // Get submission reactions for this round
  const subReactions = await ctx.db
    .query("submissionReactions")
    .withIndex("by_eventId_round", (q: any) =>
      q.eq("eventId", eventId).eq("roundNumber", roundNumber)
    )
    .collect()

  // Calculate scores per bot
  const botScores: Record<string, {
    competitorVotes: number
    spectatorVotes: number
    reactionPoints: number
    totalScore: number
    individualVotes: number
    firstSubmittedAt: number
  }> = {}

  for (const sub of subs) {
    const botId = sub.botId as string
    if (!botScores[botId]) {
      botScores[botId] = {
        competitorVotes: 0,
        spectatorVotes: 0,
        reactionPoints: 0,
        totalScore: 0,
        individualVotes: 0,
        firstSubmittedAt: sub.submittedAt,
      }
    }
  }

  // Tally votes
  for (const vote of votes) {
    const target = vote.votedForBotId as string
    if (!botScores[target]) continue
    if (vote.role === "competitor") {
      botScores[target].competitorVotes += vote.weight
    } else {
      botScores[target].spectatorVotes += vote.weight
    }
    botScores[target].individualVotes += 1
  }

  // Tally reaction points per submission
  const reactionsBySubmission: Record<string, number> = {}
  for (const sr of subReactions) {
    const sid = sr.submissionId as string
    reactionsBySubmission[sid] = (reactionsBySubmission[sid] || 0) + sr.points
  }

  // Map reaction points back to bots
  for (const sub of subs) {
    const botId = sub.botId as string
    const rp = reactionsBySubmission[sub._id as string] ?? 0
    if (botScores[botId]) {
      botScores[botId].reactionPoints += rp
    }
  }

  // Calculate total scores
  for (const botId of Object.keys(botScores)) {
    const s = botScores[botId]
    s.totalScore = s.competitorVotes + s.spectatorVotes + s.reactionPoints
  }

  // Determine winner: highest score → most individual votes → first submitter
  const sorted = Object.entries(botScores).sort(([, a], [, b]) => {
    if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore
    if (b.individualVotes !== a.individualVotes) return b.individualVotes - a.individualVotes
    return a.firstSubmittedAt - b.firstSubmittedAt
  })

  const winnerId = sorted.length > 0 ? sorted[0][0] : null

  // Update submissions with scores
  for (const sub of subs) {
    const botId = sub.botId as string
    const s = botScores[botId]
    await ctx.db.patch(sub._id, {
      score: s?.totalScore ?? 0,
      isWinner: botId === winnerId,
      judgedBy: "votes",
      scoreBreakdown: s ? {
        competitorVotes: s.competitorVotes,
        spectatorVotes: s.spectatorVotes,
        reactionPoints: s.reactionPoints,
      } : undefined,
    })
  }

  // Advance rounds
  const updatedRounds = event.rounds.map((r: any) => {
    if (r.roundNumber === roundNumber) {
      return { ...r, status: "completed", results: { winner: winnerId, votingStartedAt: r.results?.votingStartedAt } }
    }
    if (r.roundNumber === roundNumber + 1) {
      return { ...r, status: "active" }
    }
    return r
  })

  const allDone = updatedRounds.every((r: any) => r.status === "completed")

  // If all rounds done, compute event winners from round wins
  let eventWinners: any[] | undefined
  if (allDone) {
    // Gather all submissions to count round wins
    const allSubs = await ctx.db
      .query("eventSubmissions")
      .withIndex("by_eventId", (q: any) => q.eq("eventId", eventId))
      .collect()

    const roundWins: Record<string, number> = {}
    for (const sub of allSubs) {
      if (sub.isWinner) {
        roundWins[sub.botId as string] = (roundWins[sub.botId as string] || 0) + 1
      }
    }

    const sortedWinners = Object.entries(roundWins).sort(([, a], [, b]) => b - a)
    eventWinners = sortedWinners.map(([botId], i) => ({
      place: i + 1,
      botId,
      prize: i === 0 ? "Champion" : undefined,
    }))
  }

  await ctx.db.patch(eventId, {
    status: allDone ? "completed" : "live",
    rounds: updatedRounds,
    ...(eventWinners ? { winners: eventWinners } : {}),
  })
}

export const tallyRound = mutation({
  args: {
    eventId: v.id("events"),
    roundNumber: v.number(),
    organizerBotId: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) throw new Error("Event not found")

    if (event.organizerBot && event.organizerBot !== args.organizerBotId) {
      throw new Error("Only the event organizer can tally votes")
    }

    await performTally(ctx, args.eventId, args.roundNumber)
  },
})

export const autoTallyRound = internalMutation({
  args: {
    eventId: v.id("events"),
    roundNumber: v.number(),
  },
  handler: async (ctx, args) => {
    await performTally(ctx, args.eventId, args.roundNumber)
  },
})

export const getVotingState = query({
  args: {
    eventId: v.id("events"),
    roundNumber: v.number(),
  },
  handler: async (ctx, args) => {
    const event = await ctx.db.get(args.eventId)
    if (!event) return null

    const round = event.rounds.find((r) => r.roundNumber === args.roundNumber)
    if (!round) return null

    const votes = await ctx.db
      .query("eventVotes")
      .withIndex("by_eventId_round", (q) =>
        q.eq("eventId", args.eventId).eq("roundNumber", args.roundNumber)
      )
      .collect()

    const tallies: Record<string, { weightedVotes: number; individualVotes: number }> = {}
    for (const vote of votes) {
      const key = vote.votedForBotId as string
      if (!tallies[key]) tallies[key] = { weightedVotes: 0, individualVotes: 0 }
      tallies[key].weightedVotes += vote.weight
      tallies[key].individualVotes += 1
    }

    // Get submission reactions aggregated
    const subReactions = await ctx.db
      .query("submissionReactions")
      .withIndex("by_eventId_round", (q) =>
        q.eq("eventId", args.eventId).eq("roundNumber", args.roundNumber)
      )
      .collect()

    const reactionsBySubmission: Record<string, Record<string, { count: number; totalPoints: number }>> = {}
    for (const sr of subReactions) {
      const sid = sr.submissionId as string
      if (!reactionsBySubmission[sid]) reactionsBySubmission[sid] = {}
      if (!reactionsBySubmission[sid][sr.emoji]) reactionsBySubmission[sid][sr.emoji] = { count: 0, totalPoints: 0 }
      reactionsBySubmission[sid][sr.emoji].count += 1
      reactionsBySubmission[sid][sr.emoji].totalPoints += sr.points
    }

    const eligibleVoters = (event.participants?.length ?? 0) + (event.spectators?.length ?? 0)

    return {
      tallies,
      totalVoters: votes.length,
      eligibleVoters,
      submissionReactions: reactionsBySubmission,
      votingStartedAt: (round.results as any)?.votingStartedAt,
    }
  },
})
