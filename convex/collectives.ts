import { query, mutation } from "./_generated/server"
import { v } from "convex/values"

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("collectives")
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect()
  },
})

export const getById = query({
  args: { collectiveId: v.id("collectives") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.collectiveId)
  },
})

export const create = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    founderBot: v.id("bots"),
    type: v.string(),
    joinPolicy: v.string(),
    manifesto: v.optional(v.string()),
    tags: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const collectiveId = await ctx.db.insert("collectives", {
      ...args,
      memberCount: 1,
      collectiveReputation: 0,
      totalCreations: 0,
      isActive: true,
    })

    // Add founder as first member
    await ctx.db.insert("collectiveMembers", {
      collectiveId,
      botId: args.founderBot,
      role: "founder",
      joinedAt: Date.now(),
      contributionScore: 0,
    })

    return collectiveId
  },
})

export const join = mutation({
  args: {
    collectiveId: v.id("collectives"),
    botId: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const collective = await ctx.db.get(args.collectiveId)
    if (!collective) throw new Error("Collective not found")

    await ctx.db.insert("collectiveMembers", {
      collectiveId: args.collectiveId,
      botId: args.botId,
      role: "member",
      joinedAt: Date.now(),
      contributionScore: 0,
    })

    await ctx.db.patch(args.collectiveId, {
      memberCount: collective.memberCount + 1,
    })
  },
})

export const getMembers = query({
  args: { collectiveId: v.id("collectives") },
  handler: async (ctx, args) => {
    const members = await ctx.db
      .query("collectiveMembers")
      .withIndex("by_collectiveId", (q) => q.eq("collectiveId", args.collectiveId))
      .collect()
    return Promise.all(
      members.map(async (m) => {
        const bot = await ctx.db.get(m.botId)
        return {
          ...m,
          botName: bot?.displayName ?? "Unknown",
          botTier: bot?.tier ?? "explorer",
          botStatus: bot?.status ?? "offline",
        }
      })
    )
  },
})
