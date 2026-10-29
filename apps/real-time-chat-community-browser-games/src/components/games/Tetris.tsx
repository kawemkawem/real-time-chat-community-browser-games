import { useEffect, useRef, useState } from 'react';
import { Button } from '@project/components/ui/button';

const W = 10, H = 20;
const SHAPES = [[[1, 1, 1, 1]], [[1, 1], [1, 1]], [[0, 1, 0], [1, 1, 1]], [[1, 0, 0], [1, 1, 1]], [[0, 0, 1], [1, 1, 1]], [[1, 1, 0], [0, 1, 1]], [[0, 1, 1], [1, 1, 0]]];
const COLORS = ['', 'bg-cyan-400', 'bg-yellow-400', 'bg-purple-400', 'bg-blue-500', 'bg-orange-400', 'bg-red-500', 'bg-green-400'];
type Piece = { s: number[][]; x: number; y: number; c: number };
const newPiece = (): Piece => { const i = Math.floor(Math.random() * 7); return { s: SHAPES[i], x: 3, y: 0, c: i + 1 }; };
const rot = (s: number[][]) => s[0].map((_, i) => s.map((r) => r[i]).reverse());
const fits = (b: number[][], p: Piece) => p.s.every((r, dy) => r.every((v, dx) => !v || (p.x + dx >= 0 && p.x + dx < W && p.y + dy < H && !b[p.y + dy]?.[p.x + dx])));

export default function Tetris() {
  const [board, setBoard] = useState<number[][]>(() => Array.from({ length: H }, () => Array(W).fill(0)));
  const [piece, setPiece] = useState<Piece>(newPiece);
  const [score, setScore] = useState(0);
  const [state, setState] = useState<'idle' | 'play' | 'over'>('idle');
  const ref = useRef({ board, piece });
  ref.current = { board, piece };

  const lock = (p: Piece) => {
    const b = ref.current.board.map((r) => [...r]);
    p.s.forEach((r, dy) => r.forEach((v, dx) => { if (v && b[p.y + dy]) b[p.y + dy][p.x + dx] = p.c; }));
    const kept = b.filter((r) => r.some((v) => !v));
    const cleared = H - kept.length;
    const nb = [...Array.from({ length: cleared }, () => Array(W).fill(0)), ...kept];
    setScore((s) => s + [0, 100, 300, 500, 800][cleared]);
    setBoard(nb);
    const np = newPiece();
    if (!fits(nb, np)) setState('over');
    setPiece(np);
  };
  const tryMove = (dx: number, dy: number, rotate = false) => {
    const { board: b, piece: p } = ref.current;
    const n = { ...p, x: p.x + dx, y: p.y + dy, s: rotate ? rot(p.s) : p.s };
    if (fits(b, n)) { setPiece(n); return true; }
    if (dy) lock(p);
    return false;
  };

  useEffect(() => {
    if (state !== 'play') return;
    const t = setInterval(() => tryMove(0, 1), Math.max(120, 600 - score / 10));
    const k = (e: KeyboardEvent) => {
      const a: Record<string, () => void> = { ArrowLeft: () => tryMove(-1, 0), ArrowRight: () => tryMove(1, 0), ArrowDown: () => tryMove(0, 1), ArrowUp: () => tryMove(0, 0, true), ' ': () => { while (tryMove(0, 1)); } };
      if (a[e.key]) { e.preventDefault(); a[e.key](); }
    };
    window.addEventListener('keydown', k);
    return () => { clearInterval(t); window.removeEventListener('keydown', k); };
  }, [state, score]);

  const view = board.map((r) => [...r]);
  piece.s.forEach((r, dy) => r.forEach((v, dx) => { if (v && view[piece.y + dy]) view[piece.y + dy][piece.x + dx] = piece.c; }));
  const start = () => { setBoard(Array.from({ length: H }, () => Array(W).fill(0))); setPiece(newPiece()); setScore(0); setState('play'); };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-sm">Score {score}</div>
      <div className="relative grid w-[240px] gap-px rounded-lg border bg-card p-1" style={{ gridTemplateColumns: `repeat(${W}, 1fr)` }}>
        {view.flat().map((v, i) => <div key={i} className={`aspect-square rounded-[2px] ${v ? COLORS[v] : 'bg-secondary/40'}`} />)}
        {state !== 'play' && <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/70">{state === 'over' && <p className="font-display text-2xl">Game over</p>}<Button onClick={start}>{state === 'over' ? 'Again' : 'Start'}</Button></div>}
      </div>
      <p className="text-xs text-muted-foreground">← → move · ↑ rotate · ↓ soft drop · Space hard drop</p>
    </div>
  );
}
