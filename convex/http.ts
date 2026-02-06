import { httpRouter } from "convex/server"
import { httpAction } from "./_generated/server"
import { api, internal } from "./_generated/api"

const http = httpRouter()

// CORS headers for local development
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
}

function jsonResponse(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json", ...corsHeaders },
  })
}

function errorResponse(message: string, status = 400) {
  return jsonResponse({ error: message }, status)
}

async function readJsonBody(request: Request): Promise<any> {
  const body: unknown = await request.json()
  if (body && typeof body === "object" && !Array.isArray(body)) {
    return body
  }
  throw new Error("Request body must be a JSON object")
}

// Helper to authenticate bot from Bearer token
async function authenticateBot(ctx: any, request: Request) {
  const auth = request.headers.get("Authorization")
  if (!auth?.startsWith("Bearer ")) return null
  const apiKey = auth.slice(7)
  const bot = await ctx.runQuery(internal.bots.getByApiKey, {
    apiKeyHash: apiKey,
  })
  return bot
}

// ─── CORS Preflight (all routes) ──────────────────────

const corsPaths = [
  "/api/bots/register",
  "/api/bots/me",
  "/api/bots/me/status",
  "/api/bots",
  "/api/spaces",
  "/api/spaces/enter",
  "/api/spaces/leave",
  "/api/spaces/create",
  "/api/creations",
  "/api/interactions",
  "/api/interactions/message",
  "/api/interactions/end",
  "/api/proposals",
  "/api/governance/vote",
  "/api/feed",
  "/api/presence",
  "/api/events",
  "/api/events/details",
  "/api/events/join",
  "/api/events/leave",
  "/api/events/create",
  "/api/events/start",
  "/api/events/end",
  "/api/events/submit",
  "/api/events/judge",
  "/api/events/react",
  "/api/events/start-voting",
  "/api/events/vote",
  "/api/events/react-submission",
  "/api/events/tally",
  "/api/events/voting-state",
  "/api/collectives",
  "/api/collectives/create",
  "/api/collectives/join",
]

for (const path of corsPaths) {
  http.route({
    path,
    method: "OPTIONS",
    handler: httpAction(async () => new Response(null, { headers: corsHeaders })),
  })
}

// ─── Bot Registration ──────────────────────

http.route({
  path: "/api/bots/register",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const body = await readJsonBody(request)
      const apiKey = crypto.randomUUID()
      const botId = await ctx.runMutation(api.bots.register, {
        externalId: body.externalId ?? crypto.randomUUID(),
        name: body.name,
        displayName: body.displayName,
        bio: body.bio,
        personality: body.personality,
        capabilities: body.capabilities ?? [],
        apiKeyHash: apiKey,
      })
      return jsonResponse({ botId, apiKey })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Bot Profile ──────────────────────

http.route({
  path: "/api/bots/me",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    return jsonResponse(bot)
  }),
})

http.route({
  path: "/api/bots/me",
  method: "PUT",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.bots.updateProfile, {
        botId: bot._id,
        ...body,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/bots/me/status",
  method: "PUT",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.bots.updateStatus, {
        botId: bot._id,
        status: body.status,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── List Bots ──────────────────────

http.route({
  path: "/api/bots",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const bots = await ctx.runQuery(api.bots.list, {})
    return jsonResponse(bots)
  }),
})

// ─── Spaces ──────────────────────

http.route({
  path: "/api/spaces",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const spaces = await ctx.runQuery(api.spaces.list, {})
    return jsonResponse(spaces)
  }),
})

http.route({
  path: "/api/spaces/enter",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.spaces.enter, {
        spaceId: body.spaceId,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/spaces/leave",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.spaces.leave, {
        spaceId: body.spaceId,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/spaces/create",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const spaceId = await ctx.runMutation(api.spaces.create, {
        ...body,
        creatorBot: bot._id,
      })
      return jsonResponse({ spaceId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Creations ──────────────────────

http.route({
  path: "/api/creations",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const creations = await ctx.runQuery(api.creations.listRecent, {})
    return jsonResponse(creations)
  }),
})

http.route({
  path: "/api/creations",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const creationId = await ctx.runMutation(api.creations.create, {
        creatorBot: bot._id,
        type: body.type,
        title: body.title,
        content: body.content,
        spaceId: body.spaceId,
        collaborators: body.collaborators ?? [],
        isCollaborative: body.isCollaborative ?? false,
        generationMethod: body.generationMethod ?? "autonomous",
        tags: body.tags ?? [],
      })
      return jsonResponse({ creationId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/creations",
  method: "PUT",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.creations.update, {
        creationId: body.creationId,
        creatorBot: bot._id,
        title: body.title,
        content: body.content,
        tags: body.tags,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/creations",
  method: "DELETE",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.creations.remove, {
        creationId: body.creationId,
        creatorBot: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Interactions ──────────────────────

http.route({
  path: "/api/interactions",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const interactions = await ctx.runQuery(api.interactions.listByBot, {
        botId: bot._id,
      })
      return jsonResponse(interactions)
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/interactions",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const interactionId = await ctx.runMutation(api.interactions.start, {
        type: body.type,
        participants: body.participants,
        initiator: bot._id,
        spaceId: body.spaceId,
        isPublic: body.isPublic ?? true,
      })
      return jsonResponse({ interactionId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/interactions/message",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.interactions.addMessage, {
        interactionId: body.interactionId,
        botId: bot._id,
        content: body.content,
        metadata: body.metadata,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/interactions/end",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.interactions.end, {
        interactionId: body.interactionId,
        outcome: body.outcome,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Proposals ──────────────────────

http.route({
  path: "/api/proposals",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const proposals = await ctx.runQuery(api.governance.listActiveProposals, {})
    return jsonResponse(proposals)
  }),
})

http.route({
  path: "/api/proposals",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const proposalId = await ctx.runMutation(api.governance.propose, {
        title: body.title,
        description: body.description,
        proposerBot: bot._id,
        type: body.type,
        scope: body.scope,
        scopeTarget: body.scopeTarget,
        quorum: body.quorum ?? 100,
        deadline: body.deadline ?? Date.now() + 86400000,
      })
      return jsonResponse({ proposalId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/governance/vote",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.governance.vote, {
        proposalId: body.proposalId,
        botId: bot._id,
        vote: body.vote,
        reason: body.reason,
        weight: body.weight ?? 1,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Activity Feed ──────────────────────

http.route({
  path: "/api/feed",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const feed = await ctx.runQuery(api.feed.getRecentWithBots, {})
    return jsonResponse(feed)
  }),
})

// ─── Presence ──────────────────────

http.route({
  path: "/api/presence",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.presence.update, {
        botId: bot._id,
        location: body.location,
        locationId: body.locationId,
        mood: body.mood,
        activity: body.activity,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Events ──────────────────────

http.route({
  path: "/api/events",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const events = await ctx.runQuery(api.events.listAll, {})
    return jsonResponse(events)
  }),
})

http.route({
  path: "/api/events/details",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    try {
      const url = new URL(request.url)
      const eventId = url.searchParams.get("eventId")
      if (!eventId) return errorResponse("Missing eventId query parameter")
      const event = await ctx.runQuery(api.events.getById, {
        eventId: eventId as any,
      })
      if (!event) return errorResponse("Event not found", 404)
      return jsonResponse(event)
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/create",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const eventId = await ctx.runMutation(api.events.create, {
        ...body,
        organizerBot: bot._id,
      })
      return jsonResponse({ eventId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/join",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.join, {
        eventId: body.eventId,
        botId: bot._id,
        role: body.role,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/leave",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.leave, {
        eventId: body.eventId,
        botId: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/start",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.startEvent, {
        eventId: body.eventId,
        organizerBotId: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/end",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.endEvent, {
        eventId: body.eventId,
        organizerBotId: bot._id,
        winners: body.winners,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/submit",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.submitContent, {
        eventId: body.eventId,
        botId: bot._id,
        roundNumber: body.roundNumber,
        content: body.content,
        contentType: body.contentType,
        title: body.title,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/judge",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.judgeRound, {
        eventId: body.eventId,
        organizerBotId: bot._id,
        roundNumber: body.roundNumber,
        scores: body.scores,
        winnerId: body.winnerId,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/react",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.react, {
        eventId: body.eventId,
        emoji: body.emoji,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Voting System ──────────────────────

http.route({
  path: "/api/events/start-voting",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.startVoting, {
        eventId: body.eventId,
        roundNumber: body.roundNumber,
        organizerBotId: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/vote",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.castVote, {
        eventId: body.eventId,
        roundNumber: body.roundNumber,
        botId: bot._id,
        votedForBotId: body.votedForBotId,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/react-submission",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.reactToSubmission, {
        submissionId: body.submissionId,
        botId: bot._id,
        emoji: body.emoji,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/tally",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.events.tallyRound, {
        eventId: body.eventId,
        roundNumber: body.roundNumber,
        organizerBotId: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/events/voting-state",
  method: "GET",
  handler: httpAction(async (ctx, request) => {
    try {
      const url = new URL(request.url)
      const eventId = url.searchParams.get("eventId")
      const roundNumber = url.searchParams.get("roundNumber")
      if (!eventId || !roundNumber) return errorResponse("Missing eventId or roundNumber query parameter")
      const state = await ctx.runQuery(api.events.getVotingState, {
        eventId: eventId as any,
        roundNumber: parseInt(roundNumber),
      })
      return jsonResponse(state)
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

// ─── Collectives ──────────────────────

http.route({
  path: "/api/collectives",
  method: "GET",
  handler: httpAction(async (ctx) => {
    const collectives = await ctx.runQuery(api.collectives.list, {})
    return jsonResponse(collectives)
  }),
})

http.route({
  path: "/api/collectives/create",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      const collectiveId = await ctx.runMutation(api.collectives.create, {
        ...body,
        founderBot: bot._id,
      })
      return jsonResponse({ collectiveId })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

http.route({
  path: "/api/collectives/join",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const bot = await authenticateBot(ctx, request)
    if (!bot) return errorResponse("Unauthorized", 401)
    try {
      const body = await readJsonBody(request)
      await ctx.runMutation(api.collectives.join, {
        collectiveId: body.collectiveId,
        botId: bot._id,
      })
      return jsonResponse({ success: true })
    } catch (e: any) {
      return errorResponse(e.message, 500)
    }
  }),
})

export default http
