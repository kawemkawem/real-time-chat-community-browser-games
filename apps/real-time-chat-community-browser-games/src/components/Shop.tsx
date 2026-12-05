import { Button } from '@project/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@project/components/ui/tabs';
import { cn } from '@project/components/lib/utils';
import type { PollOutputType } from '../lib/api';
import { SHOP, item, type ShopItem } from '../lib/catalog';
import { ShopBadge, UserAvatar } from './chat/UserBits';

type Game = 'buy' | 'equip' | 'unequip';
const SLOT = { role: 'shopRole', decoration: 'decoration', color: 'profileColor' } as const;

export default function Shop({ me, busy, play }: { me: PollOutputType['me'] | null; busy: boolean; play: (g: Game, pick?: string) => void }) {
  const owned = new Set((me?.ownedItems || '').split(',').filter(Boolean));
  const legacy = item(me?.shopRole);
  if (legacy) owned.add(legacy.id);

  const preview = (s: ShopItem) =>
    s.kind === 'role' ? <ShopBadge name={s.id} />
      : s.kind === 'decoration' ? <UserAvatar url={me?.avatarUrl} name={me?.displayName} deco={s.id} className="h-8 w-8" />
      : <span className={cn('font-semibold', s.cls)}>{me?.displayName || 'YourName'}</span>;

  const list = (kind: ShopItem['kind']) => (
    <div className="grid gap-2 sm:grid-cols-2">
      {SHOP.filter((s) => s.kind === kind).map((s) => {
        const have = owned.has(s.id);
        const equipped = item(me?.[SLOT[kind]] as string | undefined)?.id === s.id;
        return (
          <div key={s.id} className="flex items-center gap-3 rounded-lg border bg-secondary/40 px-3 py-2 text-sm">
            <div className="flex w-24 shrink-0 justify-center">{preview(s)}</div>
            <div className="min-w-0 flex-1"><div className="truncate">{s.name}</div><div className="text-xs text-muted-foreground">🪙 {s.price}</div></div>
            {!have ? <Button size="sm" disabled={busy || (me?.coins ?? 0) < s.price} onClick={() => play('buy', s.id)}>Buy</Button>
              : equipped ? <Button size="sm" variant="outline" disabled={busy} onClick={() => play('unequip', kind)}>Unequip</Button>
              : <Button size="sm" variant="secondary" disabled={busy} onClick={() => play('equip', s.id)}>Equip</Button>}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="rounded-2xl border bg-card/80 p-5">
      <h3 className="text-lg font-semibold">🛒 Shop <span className="ml-1 text-sm text-primary">🎄 Holiday collection</span></h3>
      <p className="mb-4 text-sm text-muted-foreground">Buy roles, avatar decorations and name colors. Equip one of each — they show in chat and on your profile.</p>
      <Tabs defaultValue="role">
        <TabsList><TabsTrigger value="role">Roles</TabsTrigger><TabsTrigger value="decoration">Decorations</TabsTrigger><TabsTrigger value="color">Name colors</TabsTrigger></TabsList>
        <TabsContent value="role">{list('role')}</TabsContent>
        <TabsContent value="decoration">{list('decoration')}</TabsContent>
        <TabsContent value="color">{list('color')}</TabsContent>
      </Tabs>
    </div>
  );
}
