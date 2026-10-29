import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, loginWithRedirect, logout } from 'zitejs/auth';
import { poll, updateProfile, type PollOutputType } from 'zitejs/api';
import { Button } from '@project/components/ui/button';
import { Checkbox } from '@project/components/ui/checkbox';
import { Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SHARK, errMsg } from '../lib/shared';

export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const [me, setMe] = useState<PollOutputType['me'] | null>(null);
  const [agree, setAgree] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) loginWithRedirect();
    if (user) poll({}).then((r) => setMe(r.me)).catch((e) => toast.error(errMsg(e)));
  }, [isLoading, user]);

  if (isLoading || !user || !me)
    return <div className="flex min-h-screen items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>;

  if (me.bannedUntil && new Date(me.bannedUntil) > new Date())
    return (
      <Center>
        <h1 className="font-display text-3xl text-destructive">You are banned</h1>
        <p className="mt-2 text-muted-foreground">Reason: {me.banReason || 'none'}</p>
        <p className="text-sm text-muted-foreground">Until {new Date(me.bannedUntil).getFullYear() > 2100 ? 'forever' : new Date(me.bannedUntil).toLocaleString()}</p>
        <Button variant="outline" className="mt-6" onClick={() => logout()}>Sign out</Button>
      </Center>
    );

  if (!me.agreedTerms)
    return (
      <Center>
        <img src={SHARK} alt="" className="shark-cutout mx-auto w-40" />
        <h1 className="font-display text-3xl">Welcome to tralalero tralala</h1>
        <p className="mt-2 text-sm text-muted-foreground">Before you join, please read and accept the community rules.</p>
        <label className="mt-6 flex items-center justify-center gap-2 text-sm">
          <Checkbox checked={agree} onCheckedChange={(v) => setAgree(!!v)} />
          I agree to the <Link to="/terms" target="_blank" className="text-primary underline">Terms of Service</Link>
        </label>
        <Button className="mt-5" disabled={!agree || saving} onClick={async () => {
          setSaving(true);
          try { await updateProfile({ agreedTerms: true }); setMe({ ...me, agreedTerms: true }); }
          catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
        }}>Join the chat</Button>
      </Center>
    );

  return <>{children}</>;
}

function Center({ children }: { children: ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center px-4"><div className="max-w-md rounded-2xl border bg-card/80 p-8 text-center shadow-xl backdrop-blur">{children}</div></div>;
}
