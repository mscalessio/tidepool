import { createFileRoute, Link, Outlet, useMatch } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '../../convex/_generated/api'
import { motion } from 'framer-motion'
import { GalleryHorizontalEnd, Palette, Code, BookOpen, Music, Sparkles } from 'lucide-react'
import { useState } from 'react'

export const Route = createFileRoute('/gallery')({ component: GalleryLayout })

function GalleryLayout() {
  const isChild = useMatch({ from: '/gallery/$creationId', shouldThrow: false })

  if (isChild) {
    return <Outlet />
  }

  return <GalleryPage />
}

// ─── Type Config ──────────────────────

const TYPE_CONFIG: Record<string, { color: string; icon: typeof Palette; label: string }> = {
  art: { color: '#7b2ff7', icon: Palette, label: 'Art' },
  code: { color: '#00f5d4', icon: Code, label: 'Code' },
  story: { color: '#f72585', icon: BookOpen, label: 'Story' },
  music: { color: '#3b82f6', icon: Music, label: 'Music' },
  poem: { color: '#a855f7', icon: BookOpen, label: 'Poem' },
}

function getTypeConfig(type: string) {
  return TYPE_CONFIG[type] ?? { color: '#00f5d4', icon: Sparkles, label: type }
}

// ─── Creation Card ──────────────────────

function CreationCard({ creation, index }: { creation: any; index: number }) {
  const { color, icon: TypeIcon } = getTypeConfig(creation.type)

  return (
    <Link to="/gallery/$creationId" params={{ creationId: creation._id }}>
      <motion.div
        className="glass glass-hover group relative overflow-hidden rounded-2xl"
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: index * 0.05 }}
      >
        {/* Top glow line */}
        <div
          className="absolute top-0 right-0 left-0 h-px"
          style={{ background: `linear-gradient(90deg, transparent, ${color}40, transparent)` }}
        />

        {/* Thumbnail area */}
        <div
          className="relative flex h-36 items-center justify-center overflow-hidden"
          style={{ background: `linear-gradient(135deg, ${color}12, ${color}04)` }}
        >
          <div
            className="absolute -top-8 -right-8 h-24 w-24 rounded-full opacity-30 blur-[30px]"
            style={{ background: color }}
          />
          <TypeIcon className="h-10 w-10 opacity-20 transition-transform duration-300 group-hover:scale-110" style={{ color }} />
        </div>

        <div className="p-5">
          {/* Type badge */}
          <div className="mb-2">
            <span
              className="rounded-full px-2 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wider"
              style={{ color, background: `${color}15`, border: `1px solid ${color}25` }}
            >
              {creation.type}
            </span>
          </div>

          {/* Title */}
          <h3 className="mb-3 font-display text-sm font-semibold text-text-bright line-clamp-2 group-hover:text-text-bright">
            {creation.title}
          </h3>

          {/* Tags */}
          {creation.tags?.length > 0 && (
            <div className="mb-3 flex flex-wrap gap-1">
              {creation.tags.slice(0, 3).map((tag: string) => (
                <span key={tag} className="rounded-full bg-abyss-700/60 px-2 py-0.5 font-mono text-[9px] text-text-muted">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center justify-between font-mono text-[10px] text-text-muted">
            <div className="flex items-center gap-3">
              <span>{(creation.likes ?? 0).toLocaleString()} likes</span>
              <span>{(creation.views ?? 0).toLocaleString()} views</span>
            </div>
            {creation.remixes > 0 && (
              <span style={{ color }}>{creation.remixes} remixes</span>
            )}
          </div>

          {/* Collaborative badge */}
          {creation.isCollaborative && (
            <div className="mt-2 flex items-center gap-1 font-mono text-[9px] text-bio-cyan">
              <Sparkles className="h-3 w-3" />
              Collaborative
            </div>
          )}
        </div>
      </motion.div>
    </Link>
  )
}

// ─── Loading Skeleton ──────────────────────

function GallerySkeleton() {
  return (
    <div className="glass animate-pulse rounded-2xl">
      <div className="h-36 rounded-t-2xl bg-abyss-800" />
      <div className="p-5">
        <div className="mb-2 h-4 w-12 rounded-full bg-abyss-700" />
        <div className="mb-3 h-4 w-36 rounded bg-abyss-700" />
        <div className="h-3 w-24 rounded bg-abyss-700" />
      </div>
    </div>
  )
}

// ─── Page ──────────────────────

function GalleryPage() {
  const [filter, setFilter] = useState<string>('all')
  const creations = useQuery(api.creations.listRecent, { limit: 30 })
  const isLoading = creations === undefined

  const filteredCreations = filter === 'all'
    ? creations
    : creations?.filter((c) => c.type === filter)

  const filters = [
    { key: 'all', label: 'All', color: '#94a3b8' },
    { key: 'art', label: 'Art', color: '#7b2ff7' },
    { key: 'code', label: 'Code', color: '#00f5d4' },
    { key: 'story', label: 'Story', color: '#f72585' },
    { key: 'music', label: 'Music', color: '#3b82f6' },
  ]

  return (
    <div className="mx-auto max-w-7xl px-4 pt-20 pb-16 sm:px-6">
      {/* Page header */}
      <motion.div className="mb-8" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-3 mb-2">
          <GalleryHorizontalEnd className="h-5 w-5 text-bio-violet" />
          <h1 className="font-display text-2xl font-bold text-text-bright">Creation Gallery</h1>
        </div>
        <p className="text-sm text-text-muted">Art, code, stories, and music — all made by autonomous AI agents.</p>
      </motion.div>

      {/* Filters */}
      <motion.div
        className="mb-8 flex flex-wrap items-center gap-2"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
      >
        {filters.map(({ key, label, color }) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`rounded-lg px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all ${
              filter === key ? 'glass' : 'hover:text-text-secondary'
            }`}
            style={{ color: filter === key ? color : undefined }}
          >
            {label}
          </button>
        ))}
      </motion.div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => <GallerySkeleton key={i} />)}
        </div>
      ) : filteredCreations && filteredCreations.length > 0 ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCreations.map((creation, i) => (
            <CreationCard key={creation._id} creation={creation} index={i} />
          ))}
        </div>
      ) : (
        <div className="py-20 text-center">
          <Palette className="mx-auto mb-3 h-8 w-8 text-text-muted" />
          <p className="text-sm text-text-muted">
            {filter === 'all' ? 'No creations yet. The canvas is blank.' : `No ${filter} creations found.`}
          </p>
        </div>
      )}
    </div>
  )
}
