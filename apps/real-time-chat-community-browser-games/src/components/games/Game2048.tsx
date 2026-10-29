import { useEffect, useState } from 'react';
import { Button } from '@project/components/ui/button';

type G = number[][];
const empty = (): G => Array.from({ length: 4 }, () => [0, 0, 0, 0]);
const add = (g: G): G => {
  const cells: [number, number][] = [];
  g.forEach((r, i) => r.forEach((v, j) => !v && cells.push([i, j])));
  if (!cells.length) return g;
  const [i, j] = cells[Math.floor(Math.random() * cells.length)];
  const n = g.map((r) => [...r]);
  n[i][j] = Math.random() < 0.9 ? 2 : 4;
  return n;
};
const slide = (row: number[]) => {
  const a = row.filter(Boolean);
  let s = 0;
  for (let i = 0; i < a.length - 1; i++) if (a[i] === a[i + 1]) { a[i] *= 2; s += a[i]; a.splice(i + 1, 1); }
  while (a.length < 4) a.push(0);
  return { row: a, s };
};
const rotate = (g: G): G => g[0].map((_, i) => g.map((r) => r[i]).reverse());
function move(g: G, d: number) { // 0 left,1 up,2 right,3 down -> rotate so it's left
  let m = g;
  const rot = [0, 3, 2, 1][d];
  for (let i = 0; i < rot; i++) m = rotate(m);
  let score = 0;
  m = m.map((r) => { const x = slide(r); score += x.s; return x.row; });
  for (let i = 0; i < (4 - rot) % 4; i++) m = rotate(m);
  return { g: m, score };
}
const COLORS: Record<number, string> = { 2: 'bg-sky-900', 4: 'bg-sky-800', 8: 'bg-sky-700', 16: 'bg-sky-600', 32: 'bg-sky-500', 64: 'bg-cyan-500', 128: 'bg-amber-500', 256: 'bg-amber-400', 512: 'bg-orange-500', 1024: 'bg-rose-500', 2048: 'bg-fuchsia-500' };

export default function Game2048() {
  const [g, setG] = useState<G>(() => add(add(empty())));
  const [score, setScore] = useState(0);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const d = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2, ArrowDown: 3 }[e.key];
      if (d === undefined) return;
      e.preventDefault();
      setG((cur) => {
        const r = move(cur, d);
        if (JSON.stringify(r.g) === JSON.stringify(cur)) return cur;
        setScore((s) => s + r.score);
        return add(r.g);
      });
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center gap-4 text-sm">Score {score}<Button size="sm" variant="outline" onClick={() => { setG(add(add(empty()))); setScore(0); }}>New game</Button></div>
      <div className="grid w-full max-w-[360px] grid-cols-4 gap-2 rounded-xl border bg-card p-2">
        {g.flat().map((v, i) => (
          <div key={i} className={`flex aspect-square items-center justify-center rounded-lg font-display text-2xl transition-all ${v ? COLORS[v] || 'bg-fuchsia-600' : 'bg-secondary/60'}`}>{v || ''}</div>
        ))}
      </div>
      <p className="text-xs text-muted-foreground">Arrow keys</p>
    </div>
  );
}
