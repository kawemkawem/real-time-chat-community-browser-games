import { useEffect, useState } from 'react';
import { casino, poll, type CasinoOutputType, type PollOutputType } from 'zitejs/api';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { errMsg, SHOP } from '../lib/shared';

type Result = CasinoOutputType & { text?: string; coins?: number; reels?: string[] };

export default function Casino() {
  const [me, setMe] = useState<PollOutputType['me'] | null>(null);
  const [users, setUsers] = useState<PollOutputType['profiles']>([]);
  const [bet, setBet] = useState('10');
  const [target, setTarget] = useState('');
  const [last, setLast] = useState<{ game: string; r: Result } | null>(null);
  const [busy, setBusy] = useState(false);
  const load = () => poll({}).then((r) => { setMe(r.me); setUsers(r.profiles.filter((p) => p.id !== r.me.id)); });
  useEffect(() => { load(); }, []);

  const play = async (game: 'daily' | 'coinflip' | 'slots' | 'highcard' | 'steal' | 'buy' | 'give', pick?: string) => {
    setBusy(true);
    try {
      const r = (await casino({ game, bet: Number(bet), pick, targetId: target || undefined })) as Result;
      setLast({ game, r });
      if (r.text) toast(r.text.replace(/\*\*/g, ''));
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <main className="mx-auto max-w-4xl px-5 pb-24 pt-24">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-display text-4xl">Casino</h1><p className="text-sm text-muted-foreground">Virtual coins only — no real money, ever.</p></div>
        <div className="rounded-2xl border bg-card px-5 py-3 text-right"><div className="text-xs text-muted-foreground">Balance</div><div className="font-display text-3xl text-primary">🪙 {me?.coins ?? '…'}</div><div className="text-xs">🔥 {me?.streak ?? 0} day streak</div></div>
      </div>
      <div className="mt-6 flex items-center gap-3"><span className="text-sm">Bet</span><Input type="number" min={1} value={bet} onChange={(e) => setBet(e.target.value)} className="w-32" /></div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card title="🎁 Daily reward" desc="Log in every day — the bonus grows with your streak.">
          <Button disabled={busy} onClick={() => play('daily')}>Claim daily</Button>
        </Card>
        <Card title="🪙 Coinflip" desc="Double or nothing.">
          <div className="flex gap-2"><Button disabled={busy} onClick={() => play('coinflip', 'heads')}>Heads</Button><Button disabled={busy} variant="secondary" onClick={() => play('coinflip', 'tails')}>Tails</Button></div>
          {last?.game === 'coinflip' && <p className="mt-2 text-sm">Landed {String((last.r as { side?: string }).side)}</p>}
        </Card>
        <Card title="🎰 Slots" desc="Three of a kind pays up to 25x. A pair pays 1.5x.">
          <div className="mb-3 flex gap-2 text-4xl">{(last?.game === 'slots' ? last.r.reels : ['🦈', '🦈', '🦈'])?.map((s, i) => (
            <motion.span key={`${s}${i}${last?.r.coins}`} initial={{ rotateX: 90 }} animate={{ rotateX: 0 }} transition={{ delay: i * 0.12 }} className="rounded-xl border bg-secondary px-3 py-1">{s}</motion.span>
          ))}</div>
          <Button disabled={busy} onClick={() => play('slots')}>Spin</Button>
        </Card>
        <Card title="🃏 High card" desc="Draw against the dealer. Higher card wins.">
          {last?.game === 'highcard' && <p className="mb-2 text-sm">You: {String((last.r as { you?: number }).you)} · Dealer: {String((last.r as { dealer?: number }).dealer)}</p>}
          <Button disabled={busy} onClick={() => play('highcard')}>Draw</Button>
        </Card>
        <Card title="🦈 Steal" desc="45% chance to swipe up to 250 coins. Fail and you pay a fine. 30 min cooldown.">
          <div className="flex gap-2">
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger><SelectValue placeholder="Pick a victim" /></SelectTrigger>
              <SelectContent>{users.map((u) => <SelectItem key={u.id} value={u.id}>{u.displayName} (🪙{u.coins ?? 0})</SelectItem>)}</SelectContent>
            </Select>
            <Button disabled={busy || !target} variant="destructive" onClick={() => play('steal')}>Steal</Button>
          </div>
          <Button className="mt-2" size="sm" variant="secondary" disabled={busy || !target} onClick={() => play('give')}>🎁 Give them {bet || 0} coins instead</Button>
        </Card>
        <Card title="🛒 Role Shop" desc="Buy a flex role that shows next to your name in chat.">
          <div className="space-y-2">
            {SHOP.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border bg-secondary/40 px-3 py-2 text-sm">
                <span>{s.name} <span className="text-muted-foreground">· 🪙 {s.price}</span></span>
                <Button size="sm" disabled={busy || me?.shopRole === s.name || (me?.coins ?? 0) < s.price} onClick={() => play('buy', s.id)}>{me?.shopRole === s.name ? 'Owned' : 'Buy'}</Button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </main>
  );
}

function Card({ title, desc, children }: { title: string; desc: string; children: React.ReactNode }) {
  return <div className="rounded-2xl border bg-card/80 p-5"><h3 className="text-lg font-semibold">{title}</h3><p className="mb-4 text-sm text-muted-foreground">{desc}</p>{children}</div>;
}
