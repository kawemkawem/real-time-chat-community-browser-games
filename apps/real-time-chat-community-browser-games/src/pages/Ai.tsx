import { useEffect, useRef, useState } from 'react';
import { aiChat } from 'zitejs/api';
import { Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { SHARK, errMsg } from '../lib/shared';

type M = { role: 'user' | 'assistant'; content: string };

export default function Ai() {
  const [msgs, setMsgs] = useState<M[]>([{ role: 'assistant', content: 'Tralalero tralala! 🦈👟 Ask me anything, amico.' }]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => end.current?.scrollIntoView({ behavior: 'smooth' }), [msgs, busy]);

  const send = async () => {
    if (!text.trim() || busy) return;
    const next = [...msgs, { role: 'user' as const, content: text.trim() }];
    setMsgs(next); setText(''); setBusy(true);
    try {
      const { id } = await aiChat({ action: 'ask', history: next });
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 1500));
        const r = await aiChat({ action: 'check', id });
        if (r.response) { setMsgs((m) => [...m, { role: 'assistant', content: r.response! }]); return; }
      }
      toast.error('The shark is taking too long. Try again.');
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <main className="mx-auto flex h-screen max-w-2xl flex-col px-4 pb-20 pt-20">
      <h1 className="mb-4 text-center font-display text-3xl">Speak to Tralalero</h1>
      <div className="flex-1 space-y-3 overflow-y-auto rounded-2xl border bg-card/60 p-4">
        {msgs.map((m, i) => (
          <div key={i} className={`flex gap-2 ${m.role === 'user' ? 'justify-end' : ''}`}>
            {m.role === 'assistant' && <img src={SHARK} alt="" className="shark-cutout h-8 w-8 rounded-full object-cover" />}
            <div className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-sm ${m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>{m.content}</div>
          </div>
        ))}
        {busy && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> tralala-ing…</div>}
        <div ref={end} />
      </div>
      <div className="mt-3 flex gap-2 rounded-2xl border bg-card p-2">
        <input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Say something…" className="flex-1 bg-transparent px-2 outline-none" />
        <button onClick={send} disabled={busy} className="rounded-xl bg-primary p-2 text-primary-foreground"><Send className="h-4 w-4" /></button>
      </div>
    </main>
  );
}
