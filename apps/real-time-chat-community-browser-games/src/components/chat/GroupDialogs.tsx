import { useState } from 'react';
import { toast } from 'sonner';
import { ImagePlus, Loader2 } from 'lucide-react';
import { useUpload } from 'zitejs/upload';
import { groups } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@project/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@project/components/ui/alert-dialog';
import { Input } from '@project/components/ui/input';
import { Button } from '@project/components/ui/button';
import type { ChatData, ProfileLite } from '../../pages/Chat';
import { errMsg } from '../../lib/shared';
import { UserAvatar } from './UserBits';
import MemberPicker from './MemberPicker';

export type Group = { id: string; name?: string; imageUrl?: string; ownerId?: string; members: string[] };

export function GroupIcon({ g, className = 'h-6 w-6' }: { g: { name?: string; imageUrl?: string }; className?: string }) {
  return g.imageUrl
    ? <img src={g.imageUrl} alt="" className={`${className} shrink-0 rounded-md object-cover`} />
    : <div className={`${className} flex shrink-0 items-center justify-center rounded-md bg-primary/20 text-xs font-bold text-primary`}>{(g.name || '?')[0].toUpperCase()}</div>;
}

function ImagePick({ url, setUrl }: { url: string; setUrl: (u: string) => void }) {
  const { upload, isUploading } = useUpload();
  return (
    <label className="relative flex h-16 w-16 shrink-0 cursor-pointer items-center justify-center overflow-hidden rounded-md border bg-muted">
      {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5 text-muted-foreground" />}
      <input type="file" accept="image/*" className="hidden" disabled={isUploading} onChange={async (e) => {
        const f = e.target.files?.[0]; if (!f) return;
        try { setUrl((await upload(f)).url); } catch (err) { toast.error(errMsg(err)); }
      }} />
    </label>
  );
}

const pickable = (data: ChatData, exclude: string[]) =>
  (data.profiles as ProfileLite[]).filter((p) => p.id !== data.me.id && !exclude.includes(p.id) && !data.blocked.includes(p.id));

export function CreateGroupDialog({ data, open, onClose, onCreated }: { data: ChatData; open: boolean; onClose: () => void; onCreated: (id: string) => void }) {
  const [name, setName] = useState('');
  const [img, setImg] = useState('');
  const [sel, setSel] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    if (!name.trim()) return toast.error('Give your group a name.');
    setBusy(true);
    try {
      const r = await groups({ action: 'create', name, imageUrl: img || undefined, memberIds: sel });
      setName(''); setImg(''); setSel([]); onCreated(r.id!);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Create group chat</DialogTitle></DialogHeader>
        <div className="flex items-center gap-3"><ImagePick url={img} setUrl={setImg} /><Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="Group name" /></div>
        <p className="text-xs text-muted-foreground">{sel.length} selected · up to 24 friends</p>
        <MemberPicker people={pickable(data, [])} selected={sel} onToggle={(id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : s.length < 24 ? [...s, id] : s)} />
        <DialogFooter><Button disabled={busy} onClick={submit}>{busy ? 'Creating…' : 'Create'}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function GroupSettingsDialog({ g, data, profiles, onClose, onGone, refresh }: {
  g: Group; data: ChatData; profiles: Map<string, ProfileLite>; onClose: () => void; onGone: () => void; refresh: () => void;
}) {
  const owner = g.ownerId === data.me.id;
  const [name, setName] = useState(g.name || '');
  const [img, setImg] = useState(g.imageUrl || '');
  const [inviting, setInviting] = useState(false);
  const [sel, setSel] = useState<string[]>([]);
  const [confirm, setConfirm] = useState<'delete' | 'leave' | null>(null);
  const run = async (fn: () => Promise<unknown>, msg?: string) => {
    try { await fn(); if (msg) toast.success(msg); refresh(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>{owner ? 'Group settings' : g.name}</DialogTitle></DialogHeader>
        {owner && <div className="flex items-center gap-3"><ImagePick url={img} setUrl={setImg} /><Input value={name} maxLength={40} onChange={(e) => setName(e.target.value)} /></div>}
        {inviting ? (
          <>
            <MemberPicker people={pickable(data, g.members)} selected={sel} onToggle={(id) => setSel((s) => s.includes(id) ? s.filter((x) => x !== id) : [...s, id])} />
            <div className="flex justify-end gap-2"><Button variant="ghost" onClick={() => setInviting(false)}>Cancel</Button>
              <Button disabled={!sel.length} onClick={() => run(() => groups({ action: 'invite', id: g.id, memberIds: sel }), 'Invited!').then(() => { setSel([]); setInviting(false); })}>Add {sel.length || ''}</Button></div>
          </>
        ) : (
          <div>
            <div className="mb-1 flex items-center justify-between text-xs font-semibold uppercase text-muted-foreground">Members · {g.members.length}<Button size="sm" variant="outline" onClick={() => setInviting(true)}>Invite</Button></div>
            <div className="max-h-60 space-y-1 overflow-y-auto">
              {g.members.map((id) => { const p = profiles.get(id); return (
                <div key={id} className="flex items-center gap-2 py-1">
                  <UserAvatar url={p?.avatarUrl} name={p?.displayName} className="h-6 w-6 text-xs" />
                  <span className="truncate text-sm">{p?.displayName || 'member'}</span>
                  {id === g.ownerId && <span className="rounded-sm bg-primary px-1 text-[10px] font-bold text-primary-foreground">Owner</span>}
                  {owner && id !== data.me.id && <button className="ml-auto text-xs text-muted-foreground hover:text-destructive" onClick={() => run(() => groups({ action: 'remove', id: g.id, memberIds: [id] }), 'Removed')}>Remove</button>}
                </div>
              ); })}
            </div>
          </div>
        )}
        <DialogFooter className="gap-2 sm:justify-between">
          <div className="flex gap-2">
            {owner && <Button variant="destructive" onClick={() => setConfirm('delete')}>Delete group</Button>}
            <Button variant="outline" onClick={() => setConfirm('leave')}>Leave</Button>
          </div>
          {owner && <Button onClick={() => run(() => groups({ action: 'update', id: g.id, name, imageUrl: img }), 'Saved').then(onClose)}>Save</Button>}
        </DialogFooter>
      </DialogContent>
      <AlertDialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirm === 'delete' ? 'Delete this group?' : 'Leave this group?'}</AlertDialogTitle>
            <AlertDialogDescription>{confirm === 'delete' ? 'All of its messages will be deleted for everyone. This cannot be undone.' : owner ? 'Ownership passes to the longest-standing member.' : "You'll need an invite to come back."}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => run(() => groups({ action: confirm === 'delete' ? 'delete' : 'leave', id: g.id })).then(onGone)}>{confirm === 'delete' ? 'Delete' : 'Leave'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
