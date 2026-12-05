import { useState } from 'react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { rewards } from '../../lib/api';
import { Popover, PopoverContent, PopoverTrigger } from '@project/components/ui/popover';
import { Button } from '@project/components/ui/button';
import { cn } from '@project/components/lib/utils';
import { errMsg } from '../../lib/shared';

type R = { streak: number; claimed: boolean; spun: boolean };
const SLICES = [25, 27, 29, 31, 33, 35, 26, 30];

export default function StreakPanel({ r, refresh }: { r: R; refresh: () => void }) {
  const pending = !r.claimed || !r.spun;
  return (
    <Popover>
      <PopoverTrigger className="relative flex items-center gap-1 rounded-md border bg-card px-3 py-1 text-sm font-semibold hover:bg-secondary">
        🔥 {r.streak}
        {pending && <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-destructive" />}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-4">
        <div className="text-center">
          <div className="text-4xl">🔥</div>
          <div className="text-2xl font-bold">{r.streak} day streak</div>
          <p className="text-xs text-muted-foreground">Visit chat every day to keep it going. Resets at midnight ET.</p>
          <div className="mt-2 flex justify-center gap-1">
            {Array.from({ length: 7 }).map((_, i) => (
              <span key={i} className={cn('h-2 w-6 rounded-full', i < Math.min(r.streak, 7) ? 'bg-primary' : 'bg-muted')} />
            ))}
          </div>
        </div>
        <Claim claimed={r.claimed} refresh={refresh} />
        <Spin spun={r.spun} refresh={refresh} />
      </PopoverContent>
    </Popover>
  );
}

function Claim({ claimed, refresh }: { claimed: boolean; refresh: () => void }) {
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const x = await rewards({ action: 'claim' }); toast.success(`🪙 +${x.reward} coins!`); refresh(); }
    catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="flex items-center justify-between rounded-md border bg-card p-3">
      <div><div className="text-sm font-semibold">🪙 Claim Coins</div><div className="text-xs text-muted-foreground">25–35 coins, once a day</div></div>
      <Button size="sm" disabled={claimed || busy} onClick={go}>{claimed ? 'Claimed' : 'Claim'}</Button>
    </div>
  );
}

function Spin({ spun, refresh }: { spun: boolean; refresh: () => void }) {
  const [busy, setBusy] = useState(false);
  const [angle, setAngle] = useState(0);
  const [won, setWon] = useState<number | null>(null);
  const seg = 360 / SLICES.length;
  const go = async () => {
    setBusy(true); setWon(null);
    try {
      const x = await rewards({ action: 'spin' });
      let idx = SLICES.indexOf(x.reward);
      if (idx < 0) idx = 0;
      setAngle((a) => a - (a % 360) + 360 * 5 + (360 - idx * seg - seg / 2));
      setTimeout(() => { setWon(x.reward); toast.success(`🎡 You won ${x.reward} coins!`); refresh(); setBusy(false); }, 3200);
    } catch (e) { toast.error(errMsg(e)); setBusy(false); }
  };
  const bg = `conic-gradient(${SLICES.map((_, i) => `hsl(var(--${i % 2 ? 'secondary' : 'primary'})) ${i * seg}deg ${(i + 1) * seg}deg`).join(',')})`;
  return (
    <div className="flex flex-col items-center gap-2 rounded-md border bg-card p-3">
      <div className="relative h-32 w-32">
        <div className="absolute left-1/2 top-[-6px] z-10 -translate-x-1/2 text-lg">▼</div>
        <motion.div className="relative h-full w-full rounded-full border-4 border-border" style={{ background: bg }} animate={{ rotate: angle }} transition={{ duration: 3, ease: [0.15, 0.85, 0.3, 1] }}>
          {SLICES.map((v, i) => (
            <span key={i} className="absolute left-1/2 top-1/2 text-[11px] font-bold text-primary-foreground" style={{ transform: `rotate(${i * seg + seg / 2}deg) translateY(-46px) translateX(-50%)`, transformOrigin: '0 0' }}>{v}</span>
          ))}
        </motion.div>
      </div>
      <div className="text-sm font-semibold">🎡 Daily Spin {won !== null && <span className="text-primary">· +{won}</span>}</div>
      <Button size="sm" variant={spun ? 'secondary' : 'default'} disabled={spun || busy} onClick={go}>{spun && !busy ? 'Claimed · back tomorrow' : busy ? 'Spinning…' : 'Spin'}</Button>
    </div>
  );
}
