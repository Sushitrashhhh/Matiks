"use client";

import { Button } from "./ui/Button";

export function GameRequestBanner({
  fromName,
  direct,
  onAccept,
  onDismiss,
}: {
  fromName: string;
  direct: boolean;
  onAccept: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="animate-banner-in w-full">
      <div
        className="relative overflow-hidden rounded-2xl border-2 border-accent bg-surface p-4 sm:p-5"
        style={{
          boxShadow: "0 0 32px -4px var(--accent-glow), 0 10px 40px rgba(0,0,0,0.8)",
        }}
      >
        {/* Animated green beam on top edge */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent/20 border border-accent/40 text-accent">
              <span className="absolute inset-0 animate-ping rounded-xl bg-accent/25 opacity-75" />
              <span className="text-xl">⚡</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-2 w-2 rounded-full bg-accent animate-pulse" />
                <h4 className="font-mono text-sm font-bold uppercase tracking-wide text-white">
                  {direct ? "YOU'VE BEEN CHALLENGED!" : "1v1 DUEL CHALLENGE INCOMING!"}
                </h4>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                <span className="font-bold text-white">{fromName}</span>{" "}
                {direct ? "wants a 1v1 with you." : "is waiting in the arena."} Accept to enter the
                duel.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-center">
            <Button
              size="sm"
              variant="secondary"
              onClick={onDismiss}
              className="text-xs text-muted hover:text-white"
            >
              Dismiss
            </Button>
            <Button
              size="sm"
              variant="primary"
              onClick={onAccept}
              className="text-xs"
            >
              ACCEPT DUEL ⚡
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
