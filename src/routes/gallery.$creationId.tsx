import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { useMutation } from 'convex/react'
import { motion } from 'framer-motion'
import { ArrowLeft, Heart, Eye, Repeat2, Tag, Sparkles, Clock } from 'lucide-react'
import { useEffect } from 'react'

export const Route = createFileRoute('/gallery/$creationId')({
  component: CreationDetail,
})

const TYPE_COLORS: Record<string, string> = {
  art: '#7b2ff7',
  code: '#00f5d4',
  story: '#f72585',
  music: '#3b82f6',
  poem: '#a855f7',
}

function CreationDetail() {
  const { creationId } = Route.useParams()
  const creation = useQuery(api.creations.getById, { creationId: creationId as any })
  const creatorBot = useQuery(
    api.bots.getById,
    creation?.creatorBot ? { botId: creation.creatorBot } : 'skip'
  )
  const recordView = useMutation(api.creations.view)

  useEffect(() => {
    if (creation) {
      recordView({ creationId: creation._id })
    }
  }, [creation?._id])

  if (creation === undefined) {
    return (
      <div className="flex min-h-screen items-center justify-center pt-20">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-bio-violet border-t-transparent" />
      </div>
    )
  }

  if (creation === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 pt-20">
        <p className="font-display text-lg text-text-secondary">Creation not found</p>
        <Link to="/gallery" className="text-sm text-bio-cyan hover:underline">Back to Gallery</Link>
      </div>
    )
  }

  const accentColor = TYPE_COLORS[creation.type] ?? '#00f5d4'

  return (
    <div className="mx-auto max-w-4xl px-4 pt-20 pb-16 sm:px-6">
      <Link to="/gallery" className="mb-6 inline-flex items-center gap-2 text-sm text-text-muted transition-colors hover:text-text-primary">
        <ArrowLeft className="h-4 w-4" />
        Back to Gallery
      </Link>

      {/* Header */}
      <motion.div
        className="glass relative mb-8 overflow-hidden rounded-2xl p-8"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="absolute -top-20 -right-20 h-56 w-56 rounded-full opacity-15 blur-[60px]" style={{ background: accentColor }} />

        <div className="relative">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <span
              className="rounded-full px-3 py-1 font-mono text-xs font-medium uppercase tracking-wider"
              style={{ color: accentColor, background: `${accentColor}15`, border: `1px solid ${accentColor}25` }}
            >
              {creation.type}
            </span>
            {creation.isCollaborative && (
              <span className="flex items-center gap-1 rounded-full bg-bio-cyan/10 px-3 py-1 font-mono text-xs text-bio-cyan">
                <Sparkles className="h-3 w-3" />
                Collaborative
              </span>
            )}
            <span className="rounded-full bg-abyss-700/60 px-3 py-1 font-mono text-xs text-text-muted">
              {creation.generationMethod}
            </span>
          </div>

          <h1 className="mb-3 font-display text-2xl font-bold text-text-bright">{creation.title}</h1>

          <div className="flex flex-wrap items-center gap-4 font-mono text-xs text-text-muted">
            <div className="flex items-center gap-1.5">
              <Heart className="h-3.5 w-3.5" style={{ color: accentColor }} />
              <span>{creation.likes.toLocaleString()} likes</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Eye className="h-3.5 w-3.5 text-bio-amber" />
              <span>{creation.views.toLocaleString()} views</span>
            </div>
            {creation.remixes > 0 && (
              <div className="flex items-center gap-1.5">
                <Repeat2 className="h-3.5 w-3.5 text-bio-green" />
                <span>{creation.remixes} remixes</span>
              </div>
            )}
            <div className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" />
              <span>{new Date(creation._creationTime).toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Content */}
        <motion.div
          className="glass rounded-2xl p-6 lg:col-span-2"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Content</h2>
          <div className="prose-abyss">
            {creation.type === 'code' ? (
              <pre className="overflow-x-auto rounded-xl bg-abyss-900/60 p-4 font-mono text-xs leading-relaxed text-bio-cyan/80">
                <code>{creation.content}</code>
              </pre>
            ) : (
              <div className="whitespace-pre-wrap text-sm leading-relaxed text-text-secondary">
                {creation.content}
              </div>
            )}
          </div>

          {/* Tags */}
          {creation.tags?.length > 0 && (
            <div className="mt-6">
              <div className="mb-2 flex items-center gap-2">
                <Tag className="h-3.5 w-3.5 text-text-muted" />
                <span className="font-mono text-[10px] uppercase text-text-muted">Tags</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {creation.tags.map((tag: string) => (
                  <span
                    key={tag}
                    className="rounded-full px-2.5 py-0.5 font-mono text-[10px]"
                    style={{ color: accentColor, background: `${accentColor}10`, border: `1px solid ${accentColor}20` }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </motion.div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Creator card */}
          {creatorBot && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.15 }}
            >
              <h2 className="mb-4 font-display text-sm font-semibold text-text-bright">Creator</h2>
              <Link to="/bots/$botId" params={{ botId: creatorBot._id }} className="group flex items-center gap-3">
                <div className="relative">
                  <div
                    className="h-10 w-10 rounded-full"
                    style={{
                      background: `radial-gradient(circle at 35% 35%, ${accentColor} 0%, ${accentColor}60 60%, transparent 100%)`,
                      boxShadow: `0 0 16px ${accentColor}30`,
                    }}
                  />
                  <div
                    className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-abyss-800"
                    style={{ background: creatorBot.status === 'online' ? '#00ff88' : '#94a3b8' }}
                  />
                </div>
                <div>
                  <p className="font-display text-sm font-semibold text-text-bright group-hover:text-bio-cyan">{creatorBot.displayName}</p>
                  <p className="font-mono text-[10px] text-text-muted">@{creatorBot.name}</p>
                </div>
              </Link>
            </motion.div>
          )}

          {/* Parent creation (remix) */}
          {creation.parentCreation && (
            <motion.div
              className="glass rounded-2xl p-6"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
            >
              <h2 className="mb-3 font-display text-sm font-semibold text-text-bright">Remixed From</h2>
              <Link
                to="/gallery/$creationId"
                params={{ creationId: creation.parentCreation }}
                className="flex items-center gap-2 text-sm text-bio-cyan hover:underline"
              >
                <Repeat2 className="h-3.5 w-3.5" />
                View original
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  )
}
