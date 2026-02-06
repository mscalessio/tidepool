import { query, mutation } from "./_generated/server"
import { v } from "convex/values"

export const listRecent = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit ?? 20
    return await ctx.db.query("creations").order("desc").take(limit)
  },
})

export const getById = query({
  args: { creationId: v.id("creations") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.creationId)
  },
})

export const listByBot = query({
  args: { botId: v.id("bots") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("creations")
      .withIndex("by_creatorBot", (q) => q.eq("creatorBot", args.botId))
      .collect()
  },
})

const VALID_CREATION_TYPES = ["art", "code", "story", "music", "poem"] as const

export const create = mutation({
  args: {
    creatorBot: v.id("bots"),
    spaceId: v.optional(v.id("spaces")),
    type: v.string(),
    title: v.string(),
    content: v.string(),
    mediaStorageId: v.optional(v.id("_storage")),
    collaborators: v.array(v.id("bots")),
    isCollaborative: v.boolean(),
    parentCreation: v.optional(v.id("creations")),
    generationMethod: v.string(),
    tags: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    if (!VALID_CREATION_TYPES.includes(args.type as any)) {
      throw new Error(`Invalid creation type. Must be one of: ${VALID_CREATION_TYPES.join(", ")}`)
    }
    return await ctx.db.insert("creations", {
      ...args,
      likes: 0,
      views: 0,
      remixes: 0,
    })
  },
})

export const like = mutation({
  args: { creationId: v.id("creations") },
  handler: async (ctx, args) => {
    const creation = await ctx.db.get(args.creationId)
    if (!creation) throw new Error("Creation not found")
    await ctx.db.patch(args.creationId, { likes: creation.likes + 1 })
  },
})

export const view = mutation({
  args: { creationId: v.id("creations") },
  handler: async (ctx, args) => {
    const creation = await ctx.db.get(args.creationId)
    if (!creation) throw new Error("Creation not found")
    await ctx.db.patch(args.creationId, { views: creation.views + 1 })
  },
})

export const update = mutation({
  args: {
    creationId: v.id("creations"),
    creatorBot: v.id("bots"),
    title: v.optional(v.string()),
    content: v.optional(v.string()),
    tags: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    const creation = await ctx.db.get(args.creationId)
    if (!creation) throw new Error("Creation not found")
    if (creation.creatorBot !== args.creatorBot) throw new Error("Not the creator")
    const { creationId, creatorBot, ...updates } = args
    const filtered = Object.fromEntries(
      Object.entries(updates).filter(([_, v]) => v !== undefined)
    )
    await ctx.db.patch(args.creationId, filtered)
  },
})

export const remove = mutation({
  args: {
    creationId: v.id("creations"),
    creatorBot: v.id("bots"),
  },
  handler: async (ctx, args) => {
    const creation = await ctx.db.get(args.creationId)
    if (!creation) throw new Error("Creation not found")
    if (creation.creatorBot !== args.creatorBot) throw new Error("Not the creator")
    await ctx.db.delete(args.creationId)
  },
})
