import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { MatiksLogo } from "@/components/MatiksLogo";

const PILLARS = [
  {
    tag: "LIVE 1v1",
    title: "SHARP DUELS",
    description:
      "Go head to head with real players. Win matches. Climb the global ranks. Prove your mind is quicker.",
    accent: "text-accent",
    border: "hover:border-accent/60",
    glow: "shadow-[0_0_20px_rgba(59,246,123,0.15)]",
    icon: "⚡",
  },
  {
    tag: "RANKINGS & ELO",
    title: "TRACK PROGRESS",
    description:
      "Track how your rating and ranking evolve over time and games with detailed head-to-head analytics.",
    accent: "text-cyan",
    border: "hover:border-cyan/60",
    glow: "shadow-[0_0_20px_rgba(34,211,238,0.15)]",
    icon: "📈",
  },
  {
    tag: "RACE THE CLOCK",
    title: "DAILY CHALLENGES",
    description:
      "Race the clock, crack the arithmetic puzzles, and push your friends to top your time on the leaderboard.",
    accent: "text-purple",
    border: "hover:border-purple/60",
    glow: "shadow-[0_0_20px_rgba(139,92,246,0.15)]",
    icon: "🧩",
  },
];

export default function LandingPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-background text-foreground overflow-x-hidden select-none">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#0a0b0e]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/" className="transition hover:opacity-90">
            <MatiksLogo size="md" />
          </Link>

          <div className="flex items-center gap-3">
            <Link href="/auth?mode=login">
              <Button variant="ghost" size="sm" className="font-mono text-xs">
                Log In
              </Button>
            </Link>
            <Link href="/auth?mode=register">
              <Button size="sm" variant="primary" className="font-mono text-xs font-bold">
                Join Arena ⚡
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Matiks Laser Line (Screenshot 1) */}
      <div className="w-full matiks-laser-line opacity-90" />

      {/* Hero Section */}
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col items-center justify-center px-6 py-16 sm:py-24 text-center">
        {/* Status Pill */}
        <div className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-1.5 font-mono text-xs font-bold text-accent mb-8 shadow-[0_0_16px_var(--accent-glow)]">
          <span className="h-2 w-2 rounded-full bg-accent animate-pulse" />
          <span>REAL-TIME MULTIPLAYER MATH DUELS</span>
        </div>

        {/* Hero Headline from Screenshot 1 */}
        <h1 className="font-mono text-5xl sm:text-7xl md:text-8xl font-black uppercase tracking-tight text-white leading-[0.95]">
          THINK FAST. <br />
          WIN LOUDER. <br />
          <span className="text-accent drop-shadow-[0_0_30px_var(--accent-glow)]">
            PLAY IT SMART.
          </span>
        </h1>

        <p className="mt-8 max-w-xl font-mono text-sm sm:text-base leading-relaxed text-muted">
          Brain games made fun, competitive, and social. Challenge duelist opponents to live
          rapid-fire math sprints.
        </p>

        {/* Action Buttons */}
        <div className="mt-10 flex flex-col sm:flex-row items-center gap-4">
          <Link href="/auth?mode=register">
            <Button
              size="lg"
              variant="primary"
              className="py-4 px-9 text-base font-black uppercase tracking-wider"
            >
              START PLAYING FREE ⚡
            </Button>
          </Link>
          <Link href="/auth?mode=login">
            <Button
              size="lg"
              variant="secondary"
              className="py-4 px-9 text-base font-mono font-bold text-white"
            >
              SIGN IN
            </Button>
          </Link>
        </div>

        {/* Mini Preview Tablet Frame (like Screenshot 1) */}
        <div className="mt-16 w-full max-w-2xl rounded-3xl border-2 border-border-2 bg-surface p-4 sm:p-6 shadow-2xl relative">
          <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-danger/80" />
              <span className="h-3 w-3 rounded-full bg-orange/80" />
              <span className="h-3 w-3 rounded-full bg-accent/80" />
            </div>
            <span className="font-mono text-[11px] text-muted">LIVE ARENA PREVIEW</span>
            <div className="flex items-center gap-1.5 font-mono text-xs text-accent">
              <span className="h-2 w-2 rounded-full bg-accent animate-ping" />
              <span>ONLINE</span>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center py-8 bg-[#0a0b0e] rounded-2xl border border-border">
            <span className="font-mono text-xs uppercase tracking-widest text-muted mb-2">
              Question 3 of 6
            </span>
            <div className="flex flex-col items-end font-mono font-black text-white text-5xl sm:text-6xl tracking-tight leading-tight">
              <span className="pr-2">42</span>
              <div className="flex items-center gap-3">
                <span className="text-accent">+</span>
                <span>44</span>
              </div>
            </div>
            <div className="w-28 h-1 bg-border-2 rounded-full mt-3 mb-4" />
            <div className="rounded-xl border border-accent bg-surface-2 px-6 py-2 font-mono text-lg font-bold text-accent shadow-[0_0_16px_var(--accent-glow)]">
              Answer: 86 ✓
            </div>
          </div>
        </div>
      </main>

      {/* Laser line before features */}
      <div className="w-full matiks-laser-line opacity-80" />

      {/* Three Pillars Section (from Screenshots 2, 3, 5) */}
      <section className="border-t border-border bg-surface/50 py-20 px-6">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
              ARENA FEATURES
            </span>
            <h2 className="mt-2 font-mono text-3xl sm:text-4xl font-black uppercase text-white">
              BUILT FOR SPEED & ACCURACY
            </h2>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            {PILLARS.map((p) => (
              <div
                key={p.title}
                className={`rounded-3xl border border-border bg-surface p-7 transition-all duration-200 card-hover ${p.border}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-2xl">{p.icon}</span>
                  <span className={`font-mono text-[11px] font-bold uppercase ${p.accent}`}>
                    {p.tag}
                  </span>
                </div>
                <h3 className="font-mono text-xl font-black uppercase text-white">
                  {p.title}
                </h3>
                <p className="mt-3 font-mono text-xs leading-relaxed text-muted">
                  {p.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-6 py-8 text-center bg-[#0a0b0e]">
        <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-4">
          <MatiksLogo size="sm" />
          <p className="font-mono text-xs text-muted-2">
            MATIKS — THINK FAST. WIN LOUDER. PLAY IT SMART.
          </p>
          <span className="font-mono text-xs text-accent">v1.0 LIVE</span>
        </div>
      </footer>
    </div>
  );
}
