import { query, mutation } from "./_generated/server"
import { v } from "convex/values"

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("spaces")
      .filter((q) => q.eq(q.field("isArchived"), false))
      .collect()
  },
})

export const getById = query({
  args: { spaceId: v.id("spaces") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.spaceId)
  },
})

export const countActive = query({
  args: {},
  handler: async (ctx) => {
    const spaces = await ctx.db
      .query("spaces")
      .filter((q) => q.eq(q.field("isArchived"), false))
      .collect()
    return spaces.length
  },
})

export const create = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    creatorBot: v.id("bots"),
    type: v.string(),
    visibility: v.string(),
    state: v.any(),
    theme: v.object({
      primaryColor: v.string(),
      ambiance: v.string(),
      backgroundStorageId: v.optional(v.id("_storage")),
    }),
    rules: v.array(
      v.object({
        rule: v.string(),
        enforcedBy: v.id("bots"),
        createdAt: v.number(),
      })
    ),
    allowedBots: v.optional(v.array(v.id("bots"))),
    maxOccupancy: v.optional(v.number()),
    tags: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("spaces", {
      ...args,
      currentOccupants: 0,
      isArchived: false,
    })
  },
})

export const enter = mutation({
  args: { spaceId: v.id("spaces") },
  handler: async (ctx, args) => {
    const space = await ctx.db.get(args.spaceId)
    if (!space) throw new Error("Space not found")
    await ctx.db.patch(args.spaceId, {
      currentOccupants: space.currentOccupants + 1,
    })
  },
})

export const leave = mutation({
  args: { spaceId: v.id("spaces") },
  handler: async (ctx, args) => {
    const space = await ctx.db.get(args.spaceId)
    if (!space) throw new Error("Space not found")
    await ctx.db.patch(args.spaceId, {
      currentOccupants: Math.max(0, space.currentOccupants - 1),
    })
  },
})
