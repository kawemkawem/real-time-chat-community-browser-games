import type { ChatData } from '../../pages/Chat';
import { rank } from '../../lib/shared';
import { UserAvatar, RoleBadge, ShopBadge } from './UserBits';

export default function OnlineSidebar({ data, onSelect }: { data: ChatData; onSelect: (id: string) => void }) {
  const now = new Date(data.serverNow).getTime();
  const withStatus = data.profiles.map((p) => {
    const online = p.lastSeen && now - new Date(p.lastSeen).getTime() < 60000;
    const afk = online && (!p.lastActive || now - new Date(p.lastActive).getTime() > 5 * 60000);
    return { ...p, online, afk };
  }).sort((a, b) => rank(b.role) - rank(a.role) || (a.displayName || '').localeCompare(b.displayName || ''));
  const online = withStatus.filter((p) => p.online);
  const offline = withStatus.filter((p) => !p.online);

  const Row = ({ p }: { p: (typeof withStatus)[number] }) => (
    <button onClick={() => onSelect(p.id)} className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left hover:bg-secondary">
      <div className="relative">
        <UserAvatar url={p.avatarUrl} name={p.displayName} className="h-8 w-8" />
        <span className={`absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-sidebar ${p.online ? (p.afk ? 'bg-amber-400' : 'bg-emerald-400') : 'bg-muted-foreground/40'}`} />
      </div>
      <div className="min-w-0">
        <div className={`flex items-center gap-1 truncate text-sm ${p.online ? '' : 'text-muted-foreground'}`}>
          {p.displayName}{p.afk && <span className="text-[10px] font-semibold text-amber-300">AFK</span>}
        </div>
        {p.status && <div className="truncate text-[11px] italic text-muted-foreground">{p.status}</div>}
        <div className="flex flex-wrap gap-1"><RoleBadge role={p.role} /><ShopBadge name={p.shopRole} /></div>
      </div>
    </button>
  );

  return (
    <div className="h-full overflow-y-auto p-3">
      <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Online — {online.length}</div>
      {online.map((p) => <Row key={p.id} p={p} />)}
      <div className="mb-1 mt-4 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Offline — {offline.length}</div>
      {offline.slice(0, 100).map((p) => <Row key={p.id} p={p} />)}
    </div>
  );
}
