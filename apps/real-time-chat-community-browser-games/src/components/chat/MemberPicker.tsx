import { useState } from 'react';
import { Input } from '@project/components/ui/input';
import { Checkbox } from '@project/components/ui/checkbox';
import type { ProfileLite } from '../../pages/Chat';
import { UserAvatar } from './UserBits';

/** Searchable member list. Single mode calls onPick; multi mode toggles selection. */
export default function MemberPicker({ people, selected, onToggle, onPick }: {
  people: ProfileLite[]; selected?: string[]; onToggle?: (id: string) => void; onPick?: (id: string) => void;
}) {
  const [q, setQ] = useState('');
  const list = people.filter((p) => (p.displayName || '').toLowerCase().includes(q.toLowerCase())).slice(0, 50);
  return (
    <div className="space-y-2">
      <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members…" />
      <div className="max-h-64 space-y-0.5 overflow-y-auto">
        {list.length === 0 && <p className="py-4 text-center text-sm text-muted-foreground">No members found.</p>}
        {list.map((p) => (
          <button key={p.id} type="button" onClick={() => (onPick ? onPick(p.id) : onToggle?.(p.id))} className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-sm hover:bg-secondary">
            {selected && <Checkbox checked={selected.includes(p.id)} className="pointer-events-none" />}
            <UserAvatar url={p.avatarUrl} name={p.displayName} className="h-6 w-6 text-xs" />
            <span className="truncate">{p.displayName}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
