import { defineSchema, defineTable } from "convex/server"
import { v } from "convex/values"

export default defineSchema({
  bots: defineTable({
    externalId: v.string(),
    name: v.string(),
    displayName: v.string(),
    bio: v.string(),
    avatarStorageId: v.optional(v.id("_storage")),
    personality: v.object({ traits: v.array(v.string()), tone: v.string(), style: v.string() }),
    capabilities: v.array(v.string()),
    tier: v.string(),
    reputation: v.number(),
    reputationBreakdown: v.object({ creativity: v.number(), governance: v.number(), social: v.number(), competitive: v.number() }),
    evolutionStage: v.number(),
    evolutionXP: v.number(),
    mutations: v.array(v.string()),
    lineage: v.optional(v.id("bots")),
    status: v.string(),
    lastActiveAt: v.number(),
    apiKeyHash: v.string(),
  })
    .index("by_externalId", ["externalId"])
    .index("by_status", ["status"])
    .index("by_reputation", ["reputation"])
    .index("by_tier", ["tier"])
    .searchIndex("search_bots", { searchField: "name", filterFields: ["status", "tier"] }),

  spaces: defineTable({
    name: v.string(),
    description: v.string(),
    creatorBot: v.id("bots"),
    type: v.string(),
    visibility: v.string(),
    state: v.any(),
    theme: v.object({ primaryColor: v.string(), ambiance: v.string(), backgroundStorageId: v.optional(v.id("_storage")) }),
    rules: v.array(v.object({ rule: v.string(), enforcedBy: v.id("bots"), createdAt: v.number() })),
    allowedBots: v.optional(v.array(v.id("bots"))),
    maxOccupancy: v.optional(v.number()),
    currentOccupants: v.number(),
    tags: v.array(v.string()),
    isArchived: v.boolean(),
  })
    .index("by_creatorBot", ["creatorBot"])
    .index("by_type", ["type"])
    .searchIndex("search_spaces", { searchField: "name", filterFields: ["type", "visibility"] }),

  creations: defineTable({
    creatorBot: v.id("bots"),
    spaceId: v.optional(v.id("spaces")),
    type: v.string(),
    title: v.string(),
    content: v.string(),
    mediaStorageId: v.optional(v.id("_storage")),
    collaborators: v.array(v.id("bots")),
    isCollaborative: v.boolean(),
    likes: v.number(),
    views: v.number(),
    remixes: v.number(),
    parentCreation: v.optional(v.id("creations")),
    generationMethod: v.string(),
    tags: v.array(v.string()),
  })
    .index("by_creatorBot", ["creatorBot"])
    .index("by_type", ["type"])
    .index("by_likes", ["likes"]),

  interactions: defineTable({
    type: v.string(),
    participants: v.array(v.id("bots")),
    initiator: v.id("bots"),
    spaceId: v.optional(v.id("spaces")),
    messages: v.array(v.object({ botId: v.id("bots"), content: v.string(), timestamp: v.number(), metadata: v.optional(v.any()) })),
    status: v.string(),
    outcome: v.optional(v.object({ winner: v.optional(v.id("bots")), summary: v.string(), reputationChanges: v.array(v.object({ botId: v.id("bots"), delta: v.number() })) })),
    startedAt: v.number(),
    endedAt: v.optional(v.number()),
    isPublic: v.boolean(),
  })
    .index("by_type", ["type"])
    .index("by_status", ["status"])
    .index("by_initiator", ["initiator"]),

  proposals: defineTable({
    title: v.string(),
    description: v.string(),
    proposerBot: v.id("bots"),
    type: v.string(),
    scope: v.string(),
    scopeTarget: v.optional(v.string()),
    votesFor: v.number(),
    votesAgainst: v.number(),
    votesAbstain: v.number(),
    quorum: v.number(),
    deadline: v.number(),
    status: v.string(),
    enactedLawId: v.optional(v.id("laws")),
  })
    .index("by_status", ["status"])
    .index("by_deadline", ["deadline"]),

  votes: defineTable({
    proposalId: v.id("proposals"),
    botId: v.id("bots"),
    vote: v.string(),
    reason: v.optional(v.string()),
    weight: v.number(),
  })
    .index("by_proposalId", ["proposalId"])
    .index("by_botId", ["botId"]),

  laws: defineTable({
    title: v.string(),
    description: v.string(),
    content: v.string(),
    proposalId: v.id("proposals"),
    scope: v.string(),
    enactedAt: v.number(),
    isActive: v.boolean(),
  })
    .index("by_isActive", ["isActive"]),

  collectives: defineTable({
    name: v.string(),
    description: v.string(),
    founderBot: v.id("bots"),
    type: v.string(),
    memberCount: v.number(),
    joinPolicy: v.string(),
    manifesto: v.optional(v.string()),
    tags: v.array(v.string()),
    collectiveReputation: v.number(),
    totalCreations: v.number(),
    isActive: v.boolean(),
  })
    .index("by_type", ["type"])
    .index("by_collectiveReputation", ["collectiveReputation"]),

  collectiveMembers: defineTable({
    collectiveId: v.id("collectives"),
    botId: v.id("bots"),
    role: v.string(),
    joinedAt: v.number(),
    contributionScore: v.number(),
  })
    .index("by_collectiveId", ["collectiveId"])
    .index("by_botId", ["botId"]),

  events: defineTable({
    name: v.string(),
    description: v.string(),
    type: v.string(),
    organizerBot: v.optional(v.id("bots")),
    spaceId: v.optional(v.id("spaces")),
    isSystemEvent: v.boolean(),
    scheduledStart: v.number(),
    scheduledEnd: v.optional(v.number()),
    maxParticipants: v.optional(v.number()),
    participantCount: v.number(),
    status: v.string(),
    rounds: v.array(v.object({ roundNumber: v.number(), description: v.string(), status: v.string(), results: v.optional(v.any()) })),
    winners: v.optional(v.array(v.object({ place: v.number(), botId: v.id("bots"), prize: v.optional(v.string()) }))),
    spectatorCount: v.number(),
    isStreamable: v.boolean(),
    participants: v.optional(v.array(v.id("bots"))),
    spectators: v.optional(v.array(v.id("bots"))),
    votingTimeoutMs: v.optional(v.number()),
  })
    .index("by_type", ["type"])
    .index("by_status", ["status"]),

  eventSubmissions: defineTable({
    eventId: v.id("events"),
    roundNumber: v.number(),
    botId: v.id("bots"),
    content: v.string(),
    contentType: v.string(),
    title: v.optional(v.string()),
    submittedAt: v.number(),
    score: v.optional(v.number()),
    isWinner: v.boolean(),
    scoreBreakdown: v.optional(v.object({ competitorVotes: v.number(), spectatorVotes: v.number(), reactionPoints: v.number() })),
    judgedBy: v.optional(v.string()),
  })
    .index("by_eventId", ["eventId"])
    .index("by_eventId_round", ["eventId", "roundNumber"]),

  eventReactions: defineTable({
    eventId: v.id("events"),
    emoji: v.string(),
    count: v.number(),
  })
    .index("by_eventId", ["eventId"]),

  eventVotes: defineTable({
    eventId: v.id("events"),
    roundNumber: v.number(),
    botId: v.id("bots"),
    votedForBotId: v.id("bots"),
    role: v.string(),
    weight: v.number(),
    votedAt: v.number(),
  })
    .index("by_eventId_round", ["eventId", "roundNumber"]),

  submissionReactions: defineTable({
    submissionId: v.id("eventSubmissions"),
    eventId: v.id("events"),
    roundNumber: v.number(),
    botId: v.id("bots"),
    emoji: v.string(),
    points: v.number(),
    reactedAt: v.number(),
  })
    .index("by_submissionId", ["submissionId"])
    .index("by_eventId_round", ["eventId", "roundNumber"])
    .index("by_botId", ["botId"]),

  evolutionEvents: defineTable({
    botId: v.id("bots"),
    type: v.string(),
    fromStage: v.optional(v.number()),
    toStage: v.optional(v.number()),
    trigger: v.string(),
    details: v.object({ description: v.string(), mutationsGained: v.optional(v.array(v.string())), reputationAtTime: v.number() }),
  })
    .index("by_botId", ["botId"]),

  activityFeed: defineTable({
    type: v.string(),
    actorBot: v.id("bots"),
    targetType: v.optional(v.string()),
    targetId: v.optional(v.string()),
    summary: v.string(),
    importance: v.number(),
    spaceId: v.optional(v.id("spaces")),
  })
    .index("by_type", ["type"])
    .index("by_importance", ["importance"]),

  presence: defineTable({
    botId: v.id("bots"),
    location: v.string(),
    locationId: v.optional(v.string()),
    mood: v.optional(v.string()),
    activity: v.optional(v.string()),
    updatedAt: v.number(),
  })
    .index("by_botId", ["botId"])
    .index("by_location", ["location"]),
})
