import { Avatar } from "@/components/ui/Avatar";
import { StatusDot } from "@/components/ui/Badge";
import type { OnlineUser } from "@/types/ws";

export function OnlineUsersStrip({
  users,
  onChallenge,
}: {
  users: OnlineUser[];
  onChallenge?: () => void;
}) {
  if (users.length === 0) {
    return (
      <div className="flex items-center gap-3 py-2 text-xs text-muted font-mono">
        <span className="h-2 w-2 rounded-full bg-muted-2" />
        <span>No other players currently in arena</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-5 overflow-x-auto pb-2 scrollbar-none">
      {users.map((u, i) => (
        <button
          key={u.id}
          type="button"
          onClick={onChallenge}
          title={`Challenge ${u.name} to 1v1`}
          className="group flex flex-col items-center gap-1.5 shrink-0 transition-transform hover:scale-105 cursor-pointer text-left"
        >
          {/* Avatar with electric lime ring and active dot */}
          <div className="relative">
            <Avatar
              name={u.name}
              className="h-12 w-12 border-2 border-accent shadow-[0_0_14px_rgba(59,246,123,0.35)] group-hover:border-white transition-colors"
            />
            <div className="absolute -top-1 -right-1">
              <span className="relative flex h-3 w-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-75" />
                <span className="relative inline-flex h-3 w-3 rounded-full bg-accent border-2 border-surface" />
              </span>
            </div>
          </div>

          <div className="text-center w-16">
            <p className="truncate text-[11px] font-mono font-bold text-white group-hover:text-accent transition-colors">
              {u.name}
            </p>
            <p className="text-[9px] font-mono text-muted uppercase">
              {i % 2 === 0 ? "STREAK 3" : "SOLVER"}
            </p>
          </div>
        </button>
      ))}
    </div>
  );
}

export function OnlineUsersList({
  users,
  onChallenge,
}: {
  users: OnlineUser[];
  onChallenge?: () => void;
}) {
  if (users.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center">
        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-surface-2 border border-border">
          <span className="text-sm">👥</span>
        </div>
        <p className="font-mono text-xs text-muted">
          Waiting for opponents to come online...
        </p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border/60">
      {users.map((u) => (
        <div
          key={u.id}
          className="flex items-center justify-between py-3 group hover:bg-surface-2/40 px-2 rounded-xl transition-colors"
        >
          <div className="flex items-center gap-3">
            <Avatar name={u.name} className="h-9 w-9 text-[10px]" />
            <div>
              <p className="font-mono text-xs font-bold text-white group-hover:text-accent transition-colors">
                {u.name}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <StatusDot active />
                <span className="text-[10px] font-mono text-muted">READY TO DUEL</span>
              </div>
            </div>
          </div>

          {onChallenge && (
            <button
              onClick={onChallenge}
              className="text-[11px] font-mono font-bold uppercase text-accent border border-accent/40 rounded-lg px-2.5 py-1 hover:bg-accent hover:text-black transition-colors"
            >
              DUEL ⚡
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
