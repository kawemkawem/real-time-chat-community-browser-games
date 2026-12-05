import { useEffect, useRef } from 'react';
import { liveMessages } from '../lib/api';
import type { ChatData } from '../pages/Chat';

type Msg = ChatData['messages'][number];
type Target = { channelId?: string; dmWith?: string; groupId?: string };

/** Keeps a streaming connection open for the current chat and pushes new messages as they arrive. */
export function useLiveMessages(target: Target, key: string, getKnown: () => Msg[], onMessages: (key: string, msgs: Msg[]) => void) {
  const known = useRef(getKnown); known.current = getKnown;
  const push = useRef(onMessages); push.current = onMessages;

  useEffect(() => {
    if (!target.channelId && !target.dmWith && !target.groupId) return;
    let stopped = false;
    (async () => {
      while (!stopped) {
        const list = known.current();
        const last = list[list.length - 1];
        const started = Date.now();
        try {
          const s = await liveMessages({ ...target, after: last?.created || undefined, knownIds: list.slice(-30).map((m) => m.id) });
          let buf = '';
          for await (const chunk of s) {
            if (stopped) break;
            buf += chunk;
            const lines = buf.split('\n');
            buf = lines.pop() || '';
            for (const l of lines) if (l.trim()) push.current(key, JSON.parse(l) as Msg[]);
          }
        } catch { /* fall through to quick retry */ }
        if (!stopped && Date.now() - started < 3000) await new Promise((r) => setTimeout(r, 1000));
      }
    })();
    return () => { stopped = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
