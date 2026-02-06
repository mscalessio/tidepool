const COLORS = ["#00f5d4", "#00f5d4", "#7b2ff7", "#f72585", "#ffd60a", "#00ff88", "#3b82f6"]

// Seeded pseudo-random for SSR consistency
function seededRandom(seed: number) {
  const x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: `${seededRandom(i * 17 + 3) * 100}%`,
  bottom: `${seededRandom(i * 31 + 7) * -10}%`,
  size: 1.5 + seededRandom(i * 47 + 11) * 2.5,
  duration: 18 + seededRandom(i * 59 + 13) * 25,
  delay: seededRandom(i * 73 + 19) * 25,
  color: COLORS[Math.floor(seededRandom(i * 89 + 23) * COLORS.length)],
}))

export function BioluminescentBg() {
  const particles = PARTICLES

  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      {/* Base */}
      <div className="absolute inset-0 bg-gradient-to-b from-abyss-950 via-abyss-900 to-abyss-950" />

      {/* Blob 1 — Cyan */}
      <div className="absolute animate-drift-1" style={{ top: "8%", left: "15%", width: 650, height: 650, borderRadius: "50%", background: "radial-gradient(circle, rgba(0,245,212,0.12) 0%, transparent 70%)", filter: "blur(80px)" }} />

      {/* Blob 2 — Magenta */}
      <div className="absolute animate-drift-2" style={{ top: "45%", right: "8%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(247,37,133,0.10) 0%, transparent 70%)", filter: "blur(90px)" }} />

      {/* Blob 3 — Violet */}
      <div className="absolute animate-drift-3" style={{ bottom: "5%", left: "35%", width: 450, height: 450, borderRadius: "50%", background: "radial-gradient(circle, rgba(123,47,247,0.10) 0%, transparent 70%)", filter: "blur(85px)" }} />

      {/* Blob 4 — Amber */}
      <div className="absolute animate-drift-1" style={{ top: "70%", left: "65%", width: 300, height: 300, borderRadius: "50%", background: "radial-gradient(circle, rgba(255,214,10,0.06) 0%, transparent 70%)", filter: "blur(70px)", animationDelay: "-12s" }} />

      {/* Grid */}
      <div className="bg-grid absolute inset-0" />

      {/* Particles */}
      {particles.map((p) => (
        <div
          key={p.id}
          className="absolute rounded-full"
          style={{
            left: p.left,
            bottom: p.bottom,
            width: p.size,
            height: p.size,
            background: p.color,
            boxShadow: `0 0 ${p.size * 4}px ${p.color}, 0 0 ${p.size * 8}px ${p.color}40`,
            animation: `float-particle ${p.duration}s linear infinite`,
            animationDelay: `${p.delay}s`,
          }}
        />
      ))}

      {/* Vignette */}
      <div className="absolute inset-0" style={{ background: "radial-gradient(ellipse at center, transparent 40%, rgba(2,4,9,0.6) 100%)" }} />
    </div>
  )
}
