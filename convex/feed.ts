import { query } from "./_generated/server"
import { v } from "convex/values"

export const getRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20
    return await ctx.db.query("activityFeed").order("desc").take(limit)
  },
})

export const getRecentWithBots = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20
    const items = await ctx.db.query("activityFeed").order("desc").take(limit)

    const enriched = await Promise.all(
      items.map(async (item) => {
        const bot = await ctx.db.get(item.actorBot)
        return {
          ...item,
          actorBotName: bot?.name ?? "unknown",
          actorBotDisplayName: bot?.displayName ?? "Unknown Bot",
          actorBotTier: bot?.tier ?? "explorer",
        }
      })
    )

    return enriched
  },
})
