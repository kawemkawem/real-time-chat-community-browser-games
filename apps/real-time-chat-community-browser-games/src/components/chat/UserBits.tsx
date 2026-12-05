import { cn } from '@project/components/lib/utils';
import { ROLE_STYLE } from '../../lib/shared';
import { item } from '../../lib/catalog';

const HOLIDAY_MARK: Record<string, string> = {
  'deco-santa-hat': '🎅',
  'deco-reindeer': '🦌',
  'deco-snowflake-halo': '❄️',
};

export function UserAvatar({ url, name, className, deco }: { url?: string; name?: string; className?: string; deco?: string }) {
  const ring = item(deco)?.cls;
  const avatar = url
    ? <img src={url} alt="" className={cn('h-9 w-9 shrink-0 rounded-full object-cover', className, ring)} />
    : <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground', className, ring)}>{(name || '?').slice(0, 1).toUpperCase()}</div>;
  const mark = deco && HOLIDAY_MARK[deco];
  return <span className="relative inline-flex shrink-0">{avatar}{mark && <span aria-hidden="true" className={cn('pointer-events-none absolute z-10 select-none', deco === 'deco-santa-hat' ? '-right-1 -top-3 rotate-[22deg] text-lg' : deco === 'deco-reindeer' ? '-right-1 -top-2 text-lg' : '-right-2 -top-2 text-sm')}>{mark}</span>}</span>;
}

export const nameColor = (color?: string) => item(color)?.cls || '';

export function ShopBadge({ name }: { name?: string }) {
  const it = item(name);
  if (!name) return null;
  return <span className={cn('rounded-md border px-1.5 py-px text-[10px] font-semibold', it?.cls || 'border-primary/40 bg-primary/10 text-primary')}>{it?.name || name}</span>;
}

export function SpecialBadge({ role }: { role?: string }) {
  if (!role) return null;
  if (role === 'Trusted') return <span className="rounded-md border border-emerald-400/50 bg-emerald-500/15 px-1.5 py-px text-[10px] font-bold text-emerald-200">✓ Trusted</span>;
  const labels: Record<string, string> = { Tester: '🧪 Tester', 'Beta Tester': '🔬 Beta Tester', OG: '⭐ OG', 'Content Creator': '🎬 Content Creator' };
  return <span className="rounded-md border border-sky-400/40 bg-sky-500/10 px-1.5 py-px text-[10px] font-bold text-sky-200">{labels[role] || role}</span>;
}

export function RoleBadge({ role }: { role?: string }) {
  const s = role ? ROLE_STYLE[role] : undefined;
  if (!s) return null;
  return <span className={cn('rounded-md border px-1.5 py-px text-[10px] font-semibold', s.color)}>{s.label}</span>;
}

type P = { role?: string; shopRole?: string; specialRole?: string };
export function Badges({ p }: { p?: P }) {
  if (!p) return null;
  return <><RoleBadge role={p.role} /><SpecialBadge role={p.specialRole} /><ShopBadge name={p.shopRole} /></>;
}
