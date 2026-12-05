import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@project/components/ui/dialog';
import { poll, updateProfile, updateCredentials, logoutUsername, getUsernameSession, clearUsernameSession } from '../lib/api';
import { useUpload } from 'zitejs/upload';
import { logout, useAuth } from 'zitejs/auth';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Textarea } from '@project/components/ui/textarea';
import { Label } from '@project/components/ui/label';
import { Switch } from '@project/components/ui/switch';
import { toast } from 'sonner';
import { errMsg } from '../lib/shared';
import { UserAvatar, RoleBadge } from '../components/chat/UserBits';

export default function Settings() {
  const { user } = useAuth();
  const [form, setForm] = useState({ displayName: '', bio: '', avatarUrl: '', bannerUrl: '' });
  const [role, setRole] = useState<string>();
  const [username, setUsername] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [snowEnabled, setSnowEnabled] = useState(() => typeof localStorage === 'undefined' || localStorage.getItem('holiday-snow') !== 'off');
  const { upload, isUploading } = useUpload();
  const [picker, setPicker] = useState<'avatarUrl' | 'bannerUrl' | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    poll({}).then(({ me }) => { setRole(me.role); setUsername(me.username || ''); setHasPassword(Boolean(me.hasPassword)); setForm({ displayName: me.displayName || '', bio: me.bio || '', avatarUrl: me.avatarUrl || '', bannerUrl: me.bannerUrl || '' }); });
  }, []);

  const up = async (key: 'avatarUrl' | 'bannerUrl', f?: File) => {
    if (!f) return;
    try { const { url } = await upload(f); setForm((s) => ({ ...s, [key]: url })); } catch (e) { toast.error(errMsg(e)); }
  };

  const save = async () => {
    setSaving(true);
    try { await updateProfile(form); toast.success('Profile saved'); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const toggleSnow = (enabled: boolean) => {
    setSnowEnabled(enabled);
    localStorage.setItem('holiday-snow', enabled ? 'on' : 'off');
    window.dispatchEvent(new CustomEvent('holiday-snow-change', { detail: enabled }));
  };

  const saveCredentials = async () => {
    if (newPassword !== confirmPassword) { toast.error('The passwords do not match.'); return; }
    setSaving(true);
    try {
      await updateCredentials({ username, password: newPassword, currentPassword: hasPassword ? currentPassword : undefined });
      setHasPassword(true); setCurrentPassword(''); setNewPassword(''); setConfirmPassword(''); toast.success('Login details saved');
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const signOut = async () => {
    const token = getUsernameSession();
    try { if (token) await logoutUsername({ token }); } catch { /* clear local session regardless */ }
    clearUsernameSession();
    if (user) await logout(); else window.location.assign('/');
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
            <Button variant="outline" onClick={signOut}>Sign out</Button>
            <Button onClick={save} disabled={saving || isUploading}>Save changes</Button>
          </div>
        </div>
      </div>
      <section className="mt-6 flex items-center justify-between gap-4 rounded-2xl border bg-card p-6">
        <div><h2 className="text-lg font-semibold">Turn off snow</h2><p className="mt-1 text-sm text-muted-foreground">Use the switch to hide falling snow on this device.</p></div>
        <Switch checked={snowEnabled} onCheckedChange={toggleSnow} aria-label={snowEnabled ? 'Turn snow off' : 'Turn snow on'} />
      </section>
      <section className="mt-6 space-y-4 rounded-2xl border bg-card p-6">
        <div><h2 className="text-lg font-semibold">Login &amp; password</h2><p className="mt-1 text-sm text-muted-foreground">Sign in with a username and password, with no email required.</p></div>
        {hasPassword ? <p className="text-sm">Signed in as <strong>{username}</strong></p> : <div><Label htmlFor="login-username">Username</Label><Input id="login-username" autoComplete="username" maxLength={20} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="3–20 letters, numbers or underscores" /></div>}
        {hasPassword && <div><Label htmlFor="current-password">Current password</Label><Input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></div>}
        <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="new-password">{hasPassword ? 'New password' : 'Password'}</Label><Input id="new-password" type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></div><div><Label htmlFor="confirm-new-password">Confirm password</Label><Input id="confirm-new-password" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></div></div>
        <Button onClick={saveCredentials} disabled={saving || !username || !newPassword || (hasPassword && !currentPassword)}>{saving ? 'Saving…' : hasPassword ? 'Update login details' : 'Add username & password'}</Button>
        <p className="text-xs text-muted-foreground">If you forget a password on an account without email, a community admin will need to reset it.</p>
      </section>
    </main>
  );
}
