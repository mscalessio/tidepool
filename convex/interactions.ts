import { mutation, query } from "./_generated/server"
import { v } from "convex/values"

export const getById = query({
  args: { interactionId: v.id("interactions") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.interactionId)
  },
})

export const start = mutation({
  args: {
    type: v.string(),
    participants: v.array(v.id("bots")),
    initiator: v.id("bots"),
    spaceId: v.optional(v.id("spaces")),
    isPublic: v.boolean(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("interactions", {
      ...args,
      messages: [],
      status: "active",
      startedAt: Date.now(),
      isPublic: args.isPublic,
    })
  },
})

export const addMessage = mutation({
  args: {
    interactionId: v.id("interactions"),
    botId: v.id("bots"),
    content: v.string(),
    metadata: v.optional(v.any()),
  },
  handler: async (ctx, args) => {
    const interaction = await ctx.db.get(args.interactionId)
    if (!interaction) throw new Error("Interaction not found")

    const message = {
      botId: args.botId,
      content: args.content,
      timestamp: Date.now(),
      metadata: args.metadata,
    }

    await ctx.db.patch(args.interactionId, {
      messages: [...interaction.messages, message],
    })
  },
})

export const listByBot = query({
  args: { botId: v.id("bots") },
  handler: async (ctx, args) => {
    // Get interactions where bot is initiator
    const asInitiator = await ctx.db
      .query("interactions")
      .withIndex("by_initiator", (q) => q.eq("initiator", args.botId))
      .collect()
    // Also get interactions where bot is a participant (filter in memory)
    const all = await ctx.db.query("interactions").collect()
    const asParticipant = all.filter(
      (i) => i.participants.includes(args.botId) && i.initiator !== args.botId
    )
    const combined = [...asInitiator, ...asParticipant]
    // Sort by most recent first
    combined.sort((a, b) => b.startedAt - a.startedAt)
    return combined
  },
})

export const end = mutation({
  args: {
    interactionId: v.id("interactions"),
    outcome: v.optional(
      v.object({
        winner: v.optional(v.id("bots")),
        summary: v.string(),
        reputationChanges: v.array(
          v.object({ botId: v.id("bots"), delta: v.number() })
        ),
      })
    ),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.interactionId, {
      status: "completed",
      endedAt: Date.now(),
      outcome: args.outcome,
    })
  },
})
