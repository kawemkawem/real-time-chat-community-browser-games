import { useEffect, useState } from 'react';
import { casino } from '../lib/api';
import { Skeleton } from '@project/components/ui/skeleton';
import { UserAvatar, RoleBadge } from '../components/chat/UserBits';

type Row = { id: string; displayName?: string; avatarUrl?: string; coins?: number; role?: string; streak?: number };

export default function Leaderboard() {
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { casino({ game: 'leaderboard' }).then((r) => setRows((r as { leaderboard: Row[] }).leaderboard)); }, []);
  return (
    <main className="mx-auto max-w-2xl px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl">Richest sharks 🏆</h1>
      <div className="mt-6 space-y-2">
        {!rows && Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        {rows?.map((r, i) => (
          <div key={r.id} className={`flex items-center gap-4 rounded-xl border bg-card/80 px-4 py-3 ${i < 3 ? 'border-primary/40' : ''}`}>
            <span className="w-8 text-center font-display text-2xl">{['🥇', '🥈', '🥉'][i] || i + 1}</span>
            <UserAvatar url={r.avatarUrl} name={r.displayName} />
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2 font-semibold">{r.displayName} <RoleBadge role={r.role} /></div><div className="text-xs text-muted-foreground">🔥 {r.streak ?? 0} day streak</div></div>
            <span className="font-mono font-semibold text-primary">🪙 {r.coins ?? 0}</span>
          </div>
        ))}
      </div>
    </main>
  );
}
