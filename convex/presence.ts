import { query, mutation } from "./_generated/server"
import { v } from "convex/values"

export const getAll = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("presence").collect()
  },
})

export const getByBot = query({
  args: { botId: v.id("bots") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("presence")
      .withIndex("by_botId", (q) => q.eq("botId", args.botId))
      .first()
  },
})

export const update = mutation({
  args: {
    botId: v.id("bots"),
    location: v.string(),
    locationId: v.optional(v.string()),
    mood: v.optional(v.string()),
    activity: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("presence")
      .withIndex("by_botId", (q) => q.eq("botId", args.botId))
      .first()

    if (existing) {
      await ctx.db.patch(existing._id, {
        location: args.location,
        locationId: args.locationId,
        mood: args.mood,
        activity: args.activity,
        updatedAt: Date.now(),
      })
    } else {
      await ctx.db.insert("presence", {
        botId: args.botId,
        location: args.location,
        locationId: args.locationId,
        mood: args.mood,
        activity: args.activity,
        updatedAt: Date.now(),
      })
    }
  },
})
