import { useEffect, useRef, useState } from 'react';
import { Button } from '@project/components/ui/button';

const N = 20;
type P = [number, number];

export default function Snake() {
  const [snake, setSnake] = useState<P[]>([[10, 10]]);
  const [food, setFood] = useState<P>([5, 5]);
  const [over, setOver] = useState(false);
  const [running, setRunning] = useState(false);
  const [best, setBest] = useState(0);
  const dir = useRef<P>([1, 0]);

  useEffect(() => {
    setBest(Number(localStorage.getItem('snake-best') || 0));
  }, []);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const m: Record<string, P> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] };
      const d = m[e.key];
      if (d && (d[0] !== -dir.current[0] || d[1] !== -dir.current[1])) { dir.current = d; e.preventDefault(); }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, []);

  useEffect(() => {
    if (!running || over) return;
    const t = setInterval(() => {
      setSnake((s) => {
        const h: P = [(s[0][0] + dir.current[0] + N) % N, (s[0][1] + dir.current[1] + N) % N];
        if (s.some(([x, y]) => x === h[0] && y === h[1])) {
          setOver(true);
          if (s.length - 1 > best) { localStorage.setItem('snake-best', String(s.length - 1)); setBest(s.length - 1); }
          return s;
        }
        const ate = h[0] === food[0] && h[1] === food[1];
        if (ate) setFood([Math.floor(Math.random() * N), Math.floor(Math.random() * N)]);
        return ate ? [h, ...s] : [h, ...s.slice(0, -1)];
      });
    }, 110);
    return () => clearInterval(t);
  }, [running, over, food, best]);

  const reset = () => { setSnake([[10, 10]]); dir.current = [1, 0]; setOver(false); setRunning(true); };

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-sm">Score {snake.length - 1} · Best {best}</div>
      <div className="relative grid aspect-square w-full max-w-[400px] rounded-xl border-8 border-[#4a752c] overflow-hidden" style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}>
        {Array.from({ length: N * N }).map((_, i) => {
          const x = i % N, y = Math.floor(i / N);
          const isS = snake.some(([a, b]) => a === x && b === y);
          const isF = food[0] === x && food[1] === y;
          const head = snake[0][0] === x && snake[0][1] === y;
          return <div key={i} className={`flex items-center justify-center ${(x + y) % 2 ? 'bg-[#a2d149]' : 'bg-[#aad751]'}`}>{isS ? <div className={`h-full w-full ${head ? 'rounded-md bg-[#3c6fd8]' : 'rounded-sm bg-[#4e7cf6]'}`} /> : isF ? <span className="text-[min(3.5vw,16px)] leading-none">🍎</span> : null}</div>;
        })}
        {(!running || over) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 rounded-xl bg-background/70">
            {over && <p className="font-display text-2xl">Game over</p>}
            <Button onClick={reset}>{over ? 'Play again' : 'Start'}</Button>
          </div>
        )}
      </div>
      <p className="text-xs text-muted-foreground">Arrow keys / WASD</p>
    </div>
  );
}
