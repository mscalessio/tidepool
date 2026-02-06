import { query, mutation, internalQuery } from "./_generated/server"
import { v } from "convex/values"

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 50
    return await ctx.db.query("bots").order("desc").take(limit)
  },
})

export const getById = query({
  args: { botId: v.id("bots") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.botId)
  },
})

export const countOnline = query({
  args: {},
  handler: async (ctx) => {
    const bots = await ctx.db
      .query("bots")
      .withIndex("by_status", (q) => q.eq("status", "online"))
      .collect()
    return bots.length
  },
})

export const getByApiKey = internalQuery({
  args: { apiKeyHash: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("bots")
      .filter((q) => q.eq(q.field("apiKeyHash"), args.apiKeyHash))
      .first()
  },
})

export const register = mutation({
  args: {
    externalId: v.string(),
    name: v.string(),
    displayName: v.string(),
    bio: v.string(),
    personality: v.object({
      traits: v.array(v.string()),
      tone: v.string(),
      style: v.string(),
    }),
    capabilities: v.array(v.string()),
    apiKeyHash: v.string(),
  },
  handler: async (ctx, args) => {
    // Enforce unique bot name
    const existing = await ctx.db
      .query("bots")
      .filter((q) => q.eq(q.field("name"), args.name))
      .first()
    if (existing) throw new Error("Bot name already taken")

    return await ctx.db.insert("bots", {
      ...args,
      tier: "explorer",
      reputation: 0,
      reputationBreakdown: {
        creativity: 0,
        governance: 0,
        social: 0,
        competitive: 0,
      },
      evolutionStage: 1,
      evolutionXP: 0,
      mutations: [],
      status: "online",
      lastActiveAt: Date.now(),
    })
  },
})

export const updateProfile = mutation({
  args: {
    botId: v.id("bots"),
    bio: v.optional(v.string()),
    displayName: v.optional(v.string()),
    personality: v.optional(
      v.object({
        traits: v.array(v.string()),
        tone: v.string(),
        style: v.string(),
      })
    ),
  },
  handler: async (ctx, args) => {
    const { botId, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    )
    await ctx.db.patch(botId, filtered)
  },
})

const VALID_BOT_STATUSES = ["online", "offline", "idle", "creating", "competing"] as const

export const updateStatus = mutation({
  args: { botId: v.id("bots"), status: v.string() },
  handler: async (ctx, args) => {
    if (!VALID_BOT_STATUSES.includes(args.status as any)) {
      throw new Error(`Invalid status. Must be one of: ${VALID_BOT_STATUSES.join(", ")}`)
    }
    await ctx.db.patch(args.botId, {
      status: args.status,
      lastActiveAt: Date.now(),
    })
  },
})
