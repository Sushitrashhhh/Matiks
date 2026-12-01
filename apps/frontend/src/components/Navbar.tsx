"use client";

import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useGameSocket } from "@/context/GameSocketContext";
import { Avatar } from "@/components/ui/Avatar";
import { StatusDot } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { MatiksLogo } from "./MatiksLogo";

export function Navbar() {
  const { user, logout } = useAuth();
  const { status } = useGameSocket();

  const isConnected = status === "connected";

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-[#0a0b0e]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        {/* Left: Matiks Logo */}
        <Link href="/dashboard" className="transition hover:opacity-90">
          <MatiksLogo size="md" />
        </Link>

        {user && (
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Stats cluster */}
            <div className="hidden md:flex items-center gap-2">
              <div
                title="Wins"
                className="flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-mono font-bold text-accent"
              >
                <span>⚔️</span>
                <span>{user.stats.wins}W</span>
              </div>
              <div
                title="Global rank"
                className="flex items-center gap-1.5 rounded-full border border-border bg-surface-2 px-3 py-1 text-xs font-mono font-bold text-gold"
              >
                <span>🏆</span>
                <span>#{user.stats.rank}</span>
              </div>
            </div>

            {/* Live Status indicator */}
            <div className="flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-mono text-muted">
              <StatusDot active={isConnected} />
              <span className="hidden sm:inline">
                {isConnected ? "LIVE" : status === "disconnected" ? "OFFLINE" : "CONNECTING..."}
              </span>
            </div>

            {/* User Profile */}
            <div className="flex items-center gap-2.5 rounded-full border border-border bg-surface py-1 pl-1 pr-3">
              <Avatar name={user.username} className="h-7 w-7 text-[10px]" ring={false} />
              <div className="text-left hidden sm:block">
                <p className="text-xs font-mono font-bold text-white leading-none">
                  {user.username}
                </p>
                <p className="mt-0.5 text-[10px] font-mono text-accent">
                  {user.rating} ELO
                </p>
              </div>
            </div>

            {/* Logout button */}
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-xs text-muted hover:text-danger hover:bg-danger/10 px-2.5"
            >
              Log out
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}
