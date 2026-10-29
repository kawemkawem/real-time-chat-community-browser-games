import { useEffect, useRef, useState } from 'react';
import { Button } from '@project/components/ui/button';

const W = 400, H = 500, HOOP = { x: 200, y: 120, r: 30 };

export default function Basketball() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [shots, setShots] = useState(10);
  const st = useRef({ x: 200, y: 440, vx: 0, vy: 0, flying: false, scored: false, drag: null as null | { x: number; y: number }, hoopX: 200, dir: 1 });

  useEffect(() => {
    const c = ref.current!, ctx = c.getContext('2d')!;
    let raf = 0;
    const loop = () => {
      const s = st.current;
      if (score >= 3) { s.hoopX += s.dir * (1 + score * 0.15); if (s.hoopX > 330 || s.hoopX < 70) s.dir *= -1; }
      if (s.flying) {
        s.vy += 0.35; s.x += s.vx; s.y += s.vy;
        if (s.x < 15 || s.x > W - 15) s.vx *= -0.7;
        // rim collisions
        for (const rx of [s.hoopX - HOOP.r, s.hoopX + HOOP.r]) {
          const dx = s.x - rx, dy = s.y - HOOP.y, d = Math.hypot(dx, dy);
          if (d < 18) { s.vx = (dx / d) * 4; s.vy = (dy / d) * 4; }
        }
        if (!s.scored && s.vy > 0 && Math.abs(s.x - s.hoopX) < HOOP.r - 8 && Math.abs(s.y - HOOP.y) < 8) { s.scored = true; setScore((v) => v + 1); }
        if (s.y > H + 40) { Object.assign(s, { x: 200, y: 440, vx: 0, vy: 0, flying: false, scored: false }); }
      }
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#0b1a33'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#c9822b'; ctx.fillRect(0, H - 30, W, 30);
      ctx.fillStyle = '#fff'; ctx.fillRect(s.hoopX - 50, HOOP.y - 70, 100, 65);
      ctx.strokeStyle = '#e11d48'; ctx.lineWidth = 3; ctx.strokeRect(s.hoopX - 20, HOOP.y - 45, 40, 30);
      ctx.strokeStyle = '#f97316'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(s.hoopX - HOOP.r, HOOP.y); ctx.lineTo(s.hoopX + HOOP.r, HOOP.y); ctx.stroke();
      ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1;
      for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(s.hoopX + i * 9, HOOP.y); ctx.lineTo(s.hoopX + i * 5, HOOP.y + 30); ctx.stroke(); }
      if (s.drag && !s.flying) { ctx.strokeStyle = '#38bdf8'; ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + (s.x - s.drag.x), s.y + (s.y - s.drag.y)); ctx.stroke(); ctx.setLineDash([]); }
      ctx.fillStyle = '#f97316'; ctx.beginPath(); ctx.arc(s.x, s.y, 15, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7c2d12'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 15, 0, Math.PI * 2); ctx.moveTo(s.x - 15, s.y); ctx.lineTo(s.x + 15, s.y); ctx.stroke();
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [score]);

  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const down = (e: React.PointerEvent) => { if (!st.current.flying && shots > 0) st.current.drag = pos(e); };
  const move = (e: React.PointerEvent) => { if (st.current.drag) st.current.drag = pos(e); };
  const up = () => {
    const s = st.current;
    if (!s.drag) return;
    const vx = (s.x - s.drag.x) / 9, vy = (s.y - s.drag.y) / 9;
    s.drag = null;
    if (Math.hypot(vx, vy) < 2) return;
    Object.assign(s, { vx: Math.max(-12, Math.min(12, vx)), vy: Math.max(-17, Math.min(0, vy)), flying: true });
    setShots((n) => n - 1);
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-sm">Score {score} · Balls left {shots}</div>
      <div className="relative w-full max-w-[400px]">
        <canvas ref={ref} width={W} height={H} className="w-full touch-none rounded-xl border" onPointerDown={down} onPointerMove={move} onPointerUp={up} />
        {shots === 0 && !st.current.flying && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/70">
            <p className="font-display text-2xl">Final score: {score}</p>
            <Button onClick={() => { setScore(0); setShots(10); }}>Play again</Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Drag back from the ball and release to shoot (like a slingshot). Hoop starts moving after 3 points.</p>
    </div>
  );
}
