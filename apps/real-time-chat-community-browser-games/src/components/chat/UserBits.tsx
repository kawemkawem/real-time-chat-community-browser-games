import { cn } from '@project/components/lib/utils';
import { ROLE_STYLE } from '../../lib/shared';

export function UserAvatar({ url, name, className }: { url?: string; name?: string; className?: string }) {
  return url ? (
    <img src={url} alt="" className={cn('h-9 w-9 shrink-0 rounded-full object-cover', className)} />
  ) : (
    <div className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground', className)}>
      {(name || '?').slice(0, 1).toUpperCase()}
    </div>
  );
}

export function RoleBadge({ role }: { role?: string }) {
  const s = role ? ROLE_STYLE[role] : undefined;
  if (!s) return null;
  return <span className={cn('rounded-md border px-1.5 py-px text-[10px] font-semibold', s.color)}>{s.label}</span>;
}
