import { Avatar } from "@/components/ui/Avatar";
import { StatusDot } from "@/components/ui/Badge";
import type { OnlineUser } from "@/types/ws";

type Props = {
  users: OnlineUser[];
  onChallenge?: (userId: string) => void;
  /** userId we've already sent a direct challenge to. */
  challengingId?: string;
};

export function OnlineUsersStrip({ users, onChallenge, challengingId }: Props) {
  if (users.length === 0) {
    return (
      <div className="flex items-center gap-3 py-2 font-mono text-xs text-muted">
        <span className="h-2 w-2 rounded-full bg-muted-2" />
        <span>
          No other players in the arena right now. Queue up and they&apos;ll see your challenge.
        </span>
      </div>
    );
  }

  return (
    <div className="scrollbar-none flex items-center gap-5 overflow-x-auto pb-2">
      {users.map((u) => {
        const pending = challengingId === u.id;
        return (
          <button
            key={u.id}
            type="button"
            disabled={u.inGame || !onChallenge}
            onClick={() => onChallenge?.(u.id)}
            title={u.inGame ? `${u.name} is in a duel` : `Challenge ${u.name} to a 1v1`}
            className="group flex shrink-0 cursor-pointer flex-col items-center gap-1.5 text-left transition-transform hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
          >
            <div className="relative">
              <Avatar
                name={u.name}
                className="h-12 w-12 border-2 border-accent shadow-[0_0_14px_rgba(59,246,123,0.35)] transition-colors group-hover:border-white"
              />
              <div className="absolute -top-1 -right-1">
                <StatusDot active={!u.inGame} />
              </div>
            </div>

            <div className="w-16 text-center">
              <p className="truncate font-mono text-[11px] font-bold text-white transition-colors group-hover:text-accent">
                {u.name}
              </p>
              <p className="font-mono text-[9px] uppercase text-muted">
                {pending ? "CHALLENGED" : u.inGame ? "IN DUEL" : "READY"}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}

export function OnlineUsersList({ users, onChallenge, challengingId }: Props) {
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full border border-border bg-surface-2">
          <span className="text-sm">👥</span>
        </div>
        <p className="font-mono text-xs text-muted">Waiting for opponents to come online...</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/60">
      {users.map((u) => (
        <div
          key={u.id}
          className="group flex items-center justify-between rounded-xl px-2 py-3 transition-colors hover:bg-surface-2/40"
        >
          <div className="flex items-center gap-3">
            <Avatar name={u.name} className="h-9 w-9 text-[10px]" />
            <div>
              <p className="font-mono text-xs font-bold text-white transition-colors group-hover:text-accent">
                {u.name}
              </p>
              <div className="mt-0.5 flex items-center gap-1.5">
                <StatusDot active={!u.inGame} />
                <span className="font-mono text-[10px] text-muted">
                  {u.inGame ? "IN A DUEL" : "READY TO DUEL"}
                </span>
              </div>
            </div>
          </div>

          {onChallenge && (
            <button
              type="button"
              disabled={u.inGame || challengingId === u.id}
              onClick={() => onChallenge(u.id)}
              className="cursor-pointer rounded-lg border border-accent/40 px-2.5 py-1 font-mono text-[11px] font-bold uppercase text-accent transition-colors hover:bg-accent hover:text-black disabled:cursor-not-allowed disabled:opacity-40"
            >
              {challengingId === u.id ? "SENT" : "DUEL ⚡"}
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
