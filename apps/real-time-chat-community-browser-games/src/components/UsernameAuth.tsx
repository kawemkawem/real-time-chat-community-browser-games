import { useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { z } from 'zod/v3';
import { loginWithRedirect } from 'zitejs/auth';
import { createUsernameAccount, loginUsername } from '../lib/api';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Checkbox } from '@project/components/ui/checkbox';
import { Label } from '@project/components/ui/label';
import { Loader2, Mail } from 'lucide-react';
import { SHARK, errMsg } from '../lib/shared';

type Props = { onAuthenticated: (token: string) => void };
const usernamePattern = /^[a-zA-Z0-9_]{3,20}$/;

export default function UsernameAuth({ onAuthenticated }: Props) {
  const [mode, setMode] = useState<'signup' | 'signin'>('signup');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [agree, setAgree] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault(); setError('');
    const schema = z.object({ username: z.string().trim().regex(usernamePattern, 'Username must be 3–20 letters, numbers or underscores.'), password: z.string().min(8, 'Password must be at least 8 characters.').max(128) });
    const checked = schema.safeParse({ username, password });
    if (!checked.success) { setError(checked.error.issues[0]?.message || 'Check your details.'); return; }
    if (mode === 'signup' && password !== confirm) { setError('The passwords do not match.'); return; }
    if (mode === 'signup' && !agree) { setError('Please agree to the Terms of Service.'); return; }
    setBusy(true);
    try {
      const result = mode === 'signup'
        ? await createUsernameAccount({ username: checked.data.username, password, agreedTerms: agree })
        : await loginUsername({ username: checked.data.username, password });
      onAuthenticated(result.token);
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4 py-8">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-7 shadow-2xl sm:p-9">
        <img src={SHARK} alt="" className="shark-cutout mx-auto h-20 w-24 object-contain" />
        <h1 className="mt-2 text-center font-display text-3xl">{mode === 'signup' ? 'Join the community' : 'Welcome back'}</h1>
        <p className="mt-2 text-center text-sm text-muted-foreground">{mode === 'signup' ? 'Make an account with a username—no email needed.' : 'Sign in with your community username.'}</p>
        <div className="mt-6 grid grid-cols-2 rounded-lg bg-muted p-1">
          <button type="button" onClick={() => { setMode('signup'); setError(''); }} className={`rounded-md py-2 text-sm font-medium ${mode === 'signup' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Create account</button>
          <button type="button" onClick={() => { setMode('signin'); setError(''); }} className={`rounded-md py-2 text-sm font-medium ${mode === 'signin' ? 'bg-background shadow-sm' : 'text-muted-foreground'}`}>Sign in</button>
        </div>
        <form className="mt-5 space-y-4" onSubmit={submit}>
          <div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" autoComplete="username" required maxLength={20} value={username} onChange={(e) => setUsername(e.target.value)} placeholder="sharkboy_99" /><p className="text-xs text-muted-foreground">3–20 letters, numbers or underscores</p></div>
          <div className="space-y-2"><Label htmlFor="password">Password</Label><Input id="password" type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /></div>
          {mode === 'signup' && <div className="space-y-2"><Label htmlFor="confirm-password">Confirm password</Label><Input id="confirm-password" type="password" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} /></div>}
          {mode === 'signup' && <label className="flex items-start gap-2 text-sm"><Checkbox checked={agree} onCheckedChange={(v) => setAgree(v === true)} /><span>I agree to the <Link to="/terms" target="_blank" className="text-primary underline">Terms of Service</Link></span></label>}
          {error && <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
          <Button className="w-full" type="submit" disabled={busy}>{busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{mode === 'signup' ? 'Create account' : 'Sign in'}</Button>
        </form>
        <p className="mt-4 text-center text-xs text-muted-foreground">To protect the community from repeat-ban accounts, a device identifier and your network IP address are checked when you sign in.</p>
        <div className="my-5 flex items-center gap-3 text-xs text-muted-foreground"><span className="h-px flex-1 bg-border" />optional<span className="h-px flex-1 bg-border" /></div>
        <Button variant="outline" className="w-full" onClick={() => loginWithRedirect()}><Mail className="mr-2 h-4 w-4" />Use email or Google instead</Button>
      </section>
    </main>
  );
}
