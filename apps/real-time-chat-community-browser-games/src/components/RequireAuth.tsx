import { useEffect, useState, type ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useAuth, logout } from 'zitejs/auth';
import { logoutUsername, poll, updateProfile, type PollOutputType } from '../lib/api';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import UsernameAuth from './UsernameAuth';
import { SHARK, errMsg } from '../lib/shared';
import { clearUsernameSession, getUsernameSession, saveUsernameSession } from '../lib/api';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [me, setMe] = useState<PollOutputType['me'] | null>(null);
  const [agree, setAgree] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(true);
  const [accessBlocked, setAccessBlocked] = useState('');
  const [authKey, setAuthKey] = useState(0);

  useEffect(() => {
    if (isLoading) return;
    if (!user && !getUsernameSession()) { setMe(null); setChecking(false); return; }
    setChecking(true);
    poll({}).then((r) => { setAccessBlocked(''); setMe(r.me); }).catch((e) => {
      const message = errMsg(e);
      clearUsernameSession(); setMe(null); setChecking(false);
      if (message.startsWith('Access blocked:')) setAccessBlocked(message);
      if (user) toast.error(message);
    }).finally(() => setChecking(false));
  }, [isLoading, user, authKey]);

  const acceptSession = (token: string) => { saveUsernameSession(token); setChecking(true); setAuthKey((n) => n + 1); };
  const signOut = async () => {
    const token = getUsernameSession();
    try { if (token) await logoutUsername({ token }); } catch { /* local sign-out still proceeds */ }
    clearUsernameSession();
    if (user) await logout(); else window.location.assign('/');
  };

  if (isLoading || checking) return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;
  if (accessBlocked) return <Center><h1 className="font-display text-3xl text-destructive">Access blocked</h1><p className="mt-3 text-sm text-muted-foreground">{accessBlocked}</p><Button variant="outline" className="mt-6" onClick={signOut}>Return to home</Button></Center>;
  if (!me) return <UsernameAuth onAuthenticated={acceptSession} />;
  if (me.bannedUntil && new Date(me.bannedUntil) > new Date()) return (
    <Center><h1 className="font-display text-3xl text-destructive">You are banned</h1><p className="mt-2 text-muted-foreground">Reason: {me.banReason || 'none'}</p><p className="text-sm text-muted-foreground">Until {new Date(me.bannedUntil).getFullYear() > 2100 ? 'forever' : new Date(me.bannedUntil).toLocaleString()}</p><Button variant="outline" className="mt-6" onClick={signOut}>Sign out</Button></Center>
  );
  if (!me.agreedTerms) return (
    <Center>
      <img src={SHARK} alt="" className="shark-cutout mx-auto w-40" /><h1 className="font-display text-3xl">Welcome to tralalero tralala</h1><p className="mt-2 text-sm text-muted-foreground">Before you join, please read and accept the community rules.</p>
      <label className="mt-6 flex items-center justify-center gap-2 text-sm"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} />I agree to the <Link to="/terms" target="_blank" className="text-primary underline">Terms of Service</Link></label>
      <Button className="mt-5" disabled={!agree || saving} onClick={async () => { setSaving(true); try { await updateProfile({ agreedTerms: true }); setMe({ ...me, agreedTerms: true }); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); } }}>Join the chat</Button>
    </Center>
  );
  return <>{children}</>;
}

function Center({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center px-4"><div className="max-w-md rounded-2xl border bg-card/80 p-8 text-center shadow-xl backdrop-blur">{children}</div></div>;
}
