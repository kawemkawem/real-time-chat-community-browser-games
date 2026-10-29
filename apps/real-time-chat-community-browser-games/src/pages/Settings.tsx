import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { poll, updateProfile } from 'zitejs/api';
import { useUpload } from 'zitejs/upload';
import { logout } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Label } from '@project/components/ui/label';
import { toast } from 'sonner';
import { errMsg } from '../lib/shared';
import { UserAvatar, RoleBadge } from '../components/chat/UserBits';

export default function Settings() {
  const [form, setForm] = useState({ displayName: '', bio: '', avatarUrl: '', bannerUrl: '' });
  const [role, setRole] = useState<string>();
  const [saving, setSaving] = useState(false);
  const { upload, isUploading } = useUpload();
  const [picker, setPicker] = useState<'avatarUrl' | 'bannerUrl' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    poll({}).then(({ me }) => { setRole(me.role); setForm({ displayName: me.displayName || '', bio: me.bio || '', avatarUrl: me.avatarUrl || '', bannerUrl: me.bannerUrl || '' }); });
  }, []);

  const up = async (key: 'avatarUrl' | 'bannerUrl', f?: File) => {
    if (!f) return;
    try { const { url } = await upload(f); setForm((s) => ({ ...s, [key]: url })); } catch (e) { toast.error(errMsg(e)); }
  };

  const save = async () => {
    setSaving(true);
    try { await updateProfile(form); toast.success('Profile saved'); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <main className="mx-auto max-w-2xl px-5 pb-24 pt-24">
      <h1 className="font-display text-4xl">Settings</h1>
      <div className="mt-6 overflow-hidden rounded-2xl border bg-card">
        <button type="button" onClick={() => setPicker('bannerUrl')} className="group relative block h-36 w-full bg-gradient-to-r from-primary/40 to-accent bg-cover bg-center" style={form.bannerUrl ? { backgroundImage: `url(${form.bannerUrl})` } : undefined}>
          <span className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"><Plus className="h-8 w-8 text-white" /></span>
        </button>
        <div className="space-y-5 p-6">
          <div className="-mt-16 flex items-end gap-3">
            <button type="button" onClick={() => setPicker('avatarUrl')} className="group relative rounded-full">
              <UserAvatar url={form.avatarUrl} name={form.displayName} className="h-24 w-24 border-4 border-card text-3xl" />
              <span className="absolute inset-1 flex items-center justify-center rounded-full bg-black/50 opacity-0 transition-opacity group-hover:opacity-100"><Plus className="h-7 w-7 text-white" /></span>
            </button>
            <RoleBadge role={role} />
          </div>
          <Dialog open={!!picker} onOpenChange={(o) => !o && setPicker(null)}>
            <DialogContent>
              <DialogHeader><DialogTitle>{picker === 'bannerUrl' ? 'Change banner' : 'Change profile picture'}</DialogTitle></DialogHeader>
              {picker && form[picker] && <img src={form[picker]} alt="" className={picker === 'bannerUrl' ? 'h-32 w-full rounded-lg object-cover' : 'mx-auto h-32 w-32 rounded-full object-cover'} />}
              <input ref={fileRef} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (picker) { await up(picker, f); setPicker(null); } }} />
              <Button disabled={isUploading} onClick={() => fileRef.current?.click()}>{isUploading ? 'Uploading…' : 'Upload Image'}</Button>
              <p className="text-xs text-muted-foreground">Remember to hit Save changes afterwards.</p>
            </DialogContent>
          </Dialog>
          <div><Label>Display name</Label><Input value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} />
            <p className="mt-1 text-xs text-muted-foreground">Letters, numbers and underscores. People @mention you with this.</p></div>
          <div><Label>Bio</Label><Textarea maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></div>
          <div className="flex justify-between">
            <Button variant="outline" onClick={() => logout()}>Sign out</Button>
            <Button onClick={save} disabled={saving || isUploading}>Save changes</Button>
          </div>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted-foreground">Sign-in is passwordless: you get a one-time code by email (or use Google), so there's no password to change or lose.</p>
    </main>
  );
}
