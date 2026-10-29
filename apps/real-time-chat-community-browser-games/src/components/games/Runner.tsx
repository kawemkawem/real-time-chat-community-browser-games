import { useEffect, useRef, useState } from 'react';
import { Button } from '@project/components/ui/button';

const W = 360, H = 540, LANES = [W / 6, W / 2, (W * 5) / 6];
type Ob = { lane: number; y: number; kind: 'train' | 'barrier' | 'coin' };

export default function Runner() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [state, setState] = useState<'idle' | 'play' | 'over'>('idle');
  const [score, setScore] = useState(0);
  const g = useRef({ lane: 1, x: LANES[1], jump: 0, obs: [] as Ob[], speed: 5, t: 0, dist: 0, coins: 0 });

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const s = g.current;
      if (['ArrowLeft', 'a'].includes(e.key)) s.lane = Math.max(0, s.lane - 1);
      else if (['ArrowRight', 'd'].includes(e.key)) s.lane = Math.min(2, s.lane + 1);
      else if (['ArrowUp', 'w', ' '].includes(e.key) && s.jump <= 0) s.jump = 36;
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  useEffect(() => {
    if (state !== 'play') return;
    const ctx = ref.current!.getContext('2d')!;
    let raf = 0;
    const loop = () => {
      const s = g.current;
      s.t++; s.dist += s.speed; s.speed = 5 + s.dist / 4000;
      s.x += (LANES[s.lane] - s.x) * 0.3;
      if (s.jump > 0) s.jump--;
      if (s.t % Math.max(22, 50 - Math.floor(s.dist / 1500)) === 0) {
        const lane = Math.floor(Math.random() * 3);
        const r = Math.random();
        s.obs.push({ lane, y: -100, kind: r < 0.35 ? 'train' : r < 0.7 ? 'barrier' : 'coin' });
      }
      for (const o of s.obs) o.y += s.speed;
      const py = H - 90, air = s.jump > 6;
      for (const o of s.obs) {
        if (o.lane !== s.lane) continue;
        const h = o.kind === 'train' ? 130 : 26;
        if (o.y + h > py - 20 && o.y < py + 20) {
          if (o.kind === 'coin') { o.y = H + 999; s.coins++; }
          else if (o.kind === 'train' || !air) { setState('over'); setScore(Math.floor(s.dist / 10) + s.coins * 10); return; }
        }
      }
      s.obs = s.obs.filter((o) => o.y < H + 50);
      // draw
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#334155'; for (let i = 0; i < 3; i++) ctx.fillRect(LANES[i] - 40, 0, 80, H);
      ctx.fillStyle = '#64748b'; for (let y = (s.dist % 40) - 40; y < H; y += 40) for (const l of LANES) { ctx.fillRect(l - 34, y, 68, 6); }
      for (const o of s.obs) {
        const x = LANES[o.lane];
        if (o.kind === 'train') { ctx.fillStyle = '#dc2626'; ctx.fillRect(x - 36, o.y, 72, 130); ctx.fillStyle = '#fde68a'; ctx.fillRect(x - 26, o.y + 10, 52, 22); }
        else if (o.kind === 'barrier') { ctx.fillStyle = '#facc15'; ctx.fillRect(x - 36, o.y, 72, 26); ctx.fillStyle = '#111'; for (let i = 0; i < 4; i++) ctx.fillRect(x - 32 + i * 18, o.y + 4, 9, 18); }
        else { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(x, o.y + 12, 10, 0, Math.PI * 2); ctx.fill(); }
      }
      const lift = s.jump > 0 ? Math.sin((s.jump / 36) * Math.PI) * 40 : 0;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(s.x, py + 22, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = `${44 + lift / 3}px serif`; ctx.textAlign = 'center'; ctx.fillText('🦈', s.x, py + 14 - lift);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 18px sans-serif'; ctx.textAlign = 'left';
      ctx.fillText(`${Math.floor(s.dist / 10)}m  🪙${s.coins}`, 12, 28);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [state]);

  const start = () => { g.current = { lane: 1, x: LANES[1], jump: 0, obs: [], speed: 5, t: 0, dist: 0, coins: 0 }; setState('play'); };
  const swipe = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-full max-w-[360px]">
        <canvas ref={ref} width={W} height={H} className="w-full touch-none rounded-xl border bg-slate-800"
          onPointerDown={(e) => { swipe.current = { x: e.clientX, y: e.clientY }; }}
          onPointerUp={(e) => {
            const s0 = swipe.current; if (!s0) return; swipe.current = null;
            const dx = e.clientX - s0.x, dy = e.clientY - s0.y, s = g.current;
            if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 25) s.lane = Math.max(0, Math.min(2, s.lane + Math.sign(dx)));
            else if (dy < -25 && s.jump <= 0) s.jump = 36;
          }} />
        {state !== 'play' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/70">
            {state === 'over' && <p className="font-display text-2xl">Score: {score}</p>}
            <Button onClick={start}>{state === 'over' ? 'Run again' : 'Start running'}</Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">← → switch lanes · ↑ / Space jump over barriers (dodge trains!) · swipe on mobile</p>
    </div>
  );
}
