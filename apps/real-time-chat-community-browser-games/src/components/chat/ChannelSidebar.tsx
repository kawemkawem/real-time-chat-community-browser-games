import { useState } from 'react';
import { Link, useRouter } from '@tanstack/react-router';
import { Bell, Hash, Lock, Pencil, Plus, Trash2, Megaphone, Shield } from 'lucide-react';
import { channelAdmin, markNotifications } from '../../lib/api';
import { Popover, PopoverContent, PopoverTrigger } from '@project/components/ui/popover';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@project/components/ui/dialog';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { toast } from 'sonner';
import { cn } from '@project/components/lib/utils';
import type { ChatData, ProfileLite } from '../../pages/Chat';
import { errMsg, rank } from '../../lib/shared';
import { UserAvatar, RoleBadge } from './UserBits';
import MemberPicker from './MemberPicker';
import { CreateGroupDialog, GroupIcon, type Group } from './GroupDialogs';

type Props = {
  data: ChatData; channelId?: string; dmWith?: string; groupId?: string; profiles: Map<string, ProfileLite>;
  go: (p: { channel?: string; dm?: string; group?: string }) => void; refresh: () => void;
};

export default function ChannelSidebar({ data, channelId, dmWith, groupId, profiles, go, refresh }: Props) {
  const staff = rank(data.me.role) >= 1;
  const [newDm, setNewDm] = useState(false);
  const [newGroup, setNewGroup] = useState(false);
  const [edit, setEdit] = useState<{ mode: 'create' | 'rename'; id?: string; name: string; staffOnly: boolean } | null>(null);

  const act = async (fn: () => Promise<unknown>) => {
    try { await fn(); refresh(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-14 items-center justify-between border-b px-4">
        <div className="flex items-center gap-2"><Link to="/" className="relative font-display text-2xl text-primary">TT<span aria-hidden="true" className="absolute -right-1 -top-2 text-[10px]">🎅</span></Link>{rank(data.me.role) >= 1 && <Link to="/mod" aria-label="Open moderation panel" title="Moderation panel" className="rounded-md bg-sky-500/15 p-1.5 text-sky-300"><Shield className="h-4 w-4" /></Link>}</div>
        <Notifications data={data} refresh={refresh} />
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto p-3">
        <div>
          <div className="mb-1 flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Channels
            {staff && <button onClick={() => setEdit({ mode: 'create', name: '', staffOnly: false })}><Plus className="h-3.5 w-3.5" /></button>}
          </div>
          {data.channels.map((c) => (
            <div key={c.id} className={cn('group flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm', c.id === channelId && !dmWith && !groupId ? 'bg-accent text-accent-foreground' : 'text-muted-foreground hover:bg-secondary hover:text-foreground')}>
              <button className="flex min-w-0 flex-1 items-center gap-1.5" onClick={() => go({ channel: c.id })}>
                {c.name === 'announcements' ? <Megaphone className="h-4 w-4" /> : c.staffViewOnly ? <Shield className="h-4 w-4" /> : <Hash className="h-4 w-4" />}
                <span className="truncate">{c.name}</span>
                {c.locked && <Lock className="h-3 w-3 text-amber-300" />}
              </button>
              {staff && (
                <span className="hidden gap-1 group-hover:flex">
                  <button onClick={() => setEdit({ mode: 'rename', id: c.id, name: c.name || '', staffOnly: false })}><Pencil className="h-3 w-3" /></button>
                  {rank(data.me.role) >= 3 && <button title={c.locked ? 'Unlock' : 'Lock'} onClick={() => act(() => channelAdmin({ action: c.locked ? 'unlock' : 'lock', id: c.id }))}><Lock className="h-3 w-3" /></button>}
                  <button onClick={() => act(() => channelAdmin({ action: 'delete', id: c.id }))}><Trash2 className="h-3 w-3 text-destructive" /></button>
                </span>
              )}
            </div>
          ))}
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Group chats
            <button title="New group" onClick={() => setNewGroup(true)}><Plus className="h-3.5 w-3.5" /></button>
          </div>
          {(data.groups as Group[]).length === 0 && <p className="px-2 text-xs text-muted-foreground">Create a private group with friends.</p>}
          {(data.groups as Group[]).map((g) => (
            <button key={g.id} onClick={() => go({ group: g.id })} className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm', groupId === g.id ? 'bg-accent text-accent-foreground' : 'hover:bg-secondary')}>
              <GroupIcon g={g} />
              <span className="truncate">{g.name}</span>
              <span className="ml-auto text-xs text-muted-foreground">{g.members.length}</span>
            </button>
          ))}
        </div>
        <div>
          <div className="mb-1 flex items-center justify-between px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            Direct messages
            <button title="New message" onClick={() => setNewDm(true)}><Plus className="h-3.5 w-3.5" /></button>
          </div>
          {data.dms.length === 0 && <p className="px-2 text-xs text-muted-foreground">Press + to message someone.</p>}
          {(data.dms as { id: string; last: string; mine: boolean; unread: boolean }[]).map((d) => {
            const p = profiles.get(d.id);
            if (!p || data.blocked.includes(d.id)) return null;
            return (
              <button key={d.id} onClick={() => go({ dm: d.id })} className={cn('flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm', dmWith === d.id ? 'bg-accent' : 'hover:bg-secondary')}>
                <UserAvatar url={p.avatarUrl} name={p.displayName} className="h-6 w-6 text-xs" />
                <div className="min-w-0 flex-1">
                  <div className={cn('truncate', d.unread && 'font-semibold')}>{p.displayName}</div>
                  <div className="truncate text-xs text-muted-foreground">{d.mine ? 'You: ' : ''}{d.last}</div>
                </div>
                {d.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
              </button>
            );
          })}
        </div>
      </div>
      <Dialog open={newDm} onOpenChange={setNewDm}>
        <DialogContent>
          <DialogHeader><DialogTitle>New message</DialogTitle></DialogHeader>
          <MemberPicker people={(data.profiles as ProfileLite[]).filter((p) => p.id !== data.me.id && !data.blocked.includes(p.id))} onPick={(id) => { setNewDm(false); go({ dm: id }); }} />
        </DialogContent>
      </Dialog>
      <CreateGroupDialog data={data} open={newGroup} onClose={() => setNewGroup(false)} onCreated={(id) => { setNewGroup(false); refresh(); go({ group: id }); }} />
      <Link to="/settings" className="flex items-center gap-2 border-t p-3 hover:bg-secondary">
        <UserAvatar url={data.me.avatarUrl} name={data.me.displayName} />
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold">{data.me.displayName}</div>
          <div className="flex items-center gap-1 text-xs text-muted-foreground"><RoleBadge role={data.me.role} /> 🪙 {data.me.coins ?? 0}</div>
        </div>
      </Link>
      <Dialog open={!!edit} onOpenChange={(o) => !o && setEdit(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{edit?.mode === 'create' ? 'Create channel' : 'Rename channel'}</DialogTitle></DialogHeader>
          <Input value={edit?.name || ''} onChange={(e) => edit && setEdit({ ...edit, name: e.target.value })} placeholder="channel-name" />
          {edit?.mode === 'create' && (
            <label className="flex items-center gap-2 text-sm"><Checkbox checked={edit.staffOnly} onCheckedChange={(v) => setEdit({ ...edit, staffOnly: !!v })} /> Only staff can post</label>
          )}
          <DialogFooter>
            <Button onClick={() => edit && act(async () => {
              await channelAdmin({ action: edit.mode, id: edit.id, name: edit.name, staffPostOnly: edit.staffOnly });
              setEdit(null);
            })}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Notifications({ data, refresh }: { data: ChatData; refresh: () => void }) {
  const router = useRouter();
  const n = data.notifications;
  return (
    <Popover onOpenChange={(o) => { if (!o && n.length) markNotifications({ ids: n.map((x) => x.id) }).then(refresh); }}>
      <PopoverTrigger className="relative rounded-full p-1.5 hover:bg-secondary">
        <Bell className="h-4 w-4" />
        {n.length > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold">{n.length}</span>}
      </PopoverTrigger>
      <PopoverContent className="w-72 p-2">
        {n.length === 0 ? <p className="p-3 text-center text-sm text-muted-foreground">All caught up 🦈</p> : n.map((x) => (
          <a key={x.id} href={x.link || '/chat'} onClick={(e) => { e.preventDefault(); router.history.push(x.link || '/chat'); }} className="block rounded-lg px-3 py-2 text-sm hover:bg-secondary">{x.text}</a>
        ))}
      </PopoverContent>
    </Popover>
  );
}
