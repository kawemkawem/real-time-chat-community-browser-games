import { useEffect, useRef, useState, type ReactNode } from 'react';
import { format } from 'date-fns';
import { Pin, PinOff, Trash2, Flag, Bot, Reply, Clock, AlertCircle } from 'lucide-react';
import { messageAction } from '../../lib/api';
import { toast } from 'sonner';
import { cn } from '@project/components/lib/utils';
import type { ChatData, ProfileLite } from '../../pages/Chat';
import { errMsg, rank } from '../../lib/shared';
import { UserAvatar, Badges, nameColor } from './UserBits';
import ReportDialog from './ReportDialog';

type Msg = ChatData['messages'][number];

function renderText(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*|@\w+)/g).map((part, i) =>
    part.startsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong>
      : part.startsWith('@') ? <span key={i} className="rounded bg-primary/15 px-1 text-primary">{part}</span>
      : part,
  );
}

export default function MessageList({ data, profiles, onUser, refresh, isDm, onReply, onLoadOlder, pending = {}, onRetry, onDiscard }: {
  data: ChatData; profiles: Map<string, ProfileLite>; onUser: (id: string) => void; refresh: () => void; isDm: boolean; onReply: (m: Msg) => void; onLoadOlder?: () => void;
  pending?: Record<string, 'sending' | 'failed'>; onRetry?: (id: string) => void; onDiscard?: (id: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [report, setReport] = useState<Msg | null>(null);
  const lastId = data.messages[data.messages.length - 1]?.id;
  useEffect(() => {
    const el = ref.current;
    if (el && el.scrollHeight - el.scrollTop - el.clientHeight < 300) el.scrollTop = el.scrollHeight;
  }, [lastId]);
  useEffect(() => { if (ref.current) ref.current.scrollTop = ref.current.scrollHeight; }, [data.messages[0]?.channelId, data.messages[0]?.dmKey, data.messages[0]?.groupId]);

  const staff = rank(data.me.role) >= 1;
  const pinned = data.messages.filter((m) => m.pinned);
  const visible = data.messages.filter((m) => !data.blocked.includes(m.authorId || ''));

  const act = async (id: string, action: 'delete' | 'pin' | 'unpin') => {
    try { await messageAction({ messageId: id, action }); refresh(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <>
      {pinned.length > 0 && (
        <div className="border-b bg-accent/30 px-4 py-2 text-xs">
          {pinned.slice(-3).map((m) => (
            <div key={m.id} className="flex items-center gap-2 truncate"><Pin className="h-3 w-3 shrink-0 text-primary" /><span className="truncate">{m.content || '[image]'}</span></div>
          ))}
        </div>
      )}
      <div ref={ref} className="flex-1 overflow-y-auto px-2 py-4 sm:px-4">
        {data.hasMore && onLoadOlder && <div className="mb-2 text-center"><button onClick={onLoadOlder} className="rounded-full border px-3 py-1 text-xs text-muted-foreground hover:bg-secondary hover:text-foreground">Load older messages</button></div>}
        {visible.length === 0 && <p className="mt-20 text-center text-sm text-muted-foreground">No messages yet. Say tralalero 🦈</p>}
        {visible.map((m, i) => {
          const bot = m.isBot;
          const p = bot ? undefined : profiles.get(m.authorId || '');
          const prev = visible[i - 1];
          const grouped = prev && prev.authorId === m.authorId && !bot && m.created && prev.created && new Date(m.created).getTime() - new Date(prev.created).getTime() < 5 * 60000;
          const mine = m.authorId === data.me.id;
          const status = pending[m.id];
          return (
            <div key={m.id} className={cn('group relative flex gap-3 rounded-lg px-2 hover:bg-secondary/40', grouped ? 'py-0.5' : 'mt-3 py-1', m.pinned && 'bg-primary/5', status === 'sending' && 'opacity-60')}>
              <div className="w-9 shrink-0">
                {!grouped && (bot
                  ? <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary text-lg text-primary-foreground" aria-label="TBot">🤖</div>
                  : <button onClick={() => p && onUser(p.id)}><UserAvatar url={p?.avatarUrl} name={p?.displayName} deco={p?.decoration} /></button>)}
              </div>
              <div className="min-w-0 flex-1">
                {m.replyToId && (() => { const o = data.messages.find((x) => x.id === m.replyToId); const op = o && profiles.get(o.authorId || ''); return (
                  <div className="mb-0.5 flex items-center gap-1 truncate text-xs text-muted-foreground"><Reply className="h-3 w-3 -scale-x-100" /><span className="font-semibold">@{op?.displayName || (o?.isBot ? 'TBot' : 'message')}</span><span className="truncate">{o ? (o.content || '[image]') : 'older message'}</span></div>
                ); })()}
                {!grouped && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button className={cn('font-semibold hover:underline', nameColor(p?.profileColor))} onClick={() => p && onUser(p.id)}>{bot ? 'TBot' : p?.displayName || 'deleted user'}</button>
                    {bot ? <span className="flex items-center gap-0.5 rounded bg-primary px-1 text-[10px] font-bold text-primary-foreground"><Bot className="h-3 w-3" />BOT</span> : <Badges p={p} />}
                    <span className="text-[11px] text-muted-foreground">{m.created ? format(new Date(m.created), 'MMM d, h:mm a') : ''}</span>
                  </div>
                )}
                {m.content && <p className="whitespace-pre-wrap break-words text-[15px] leading-relaxed">{renderText(m.content)}</p>}
                {m.imageUrl && <a href={m.imageUrl} target="_blank" rel="noreferrer"><img src={m.imageUrl} alt="" className="mt-1 max-h-72 max-w-full rounded-lg border" /></a>}
                {status === 'sending' && <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />Sending…</span>}
                {status === 'failed' && (
                  <div className="mt-0.5 flex items-center gap-2 text-xs text-destructive">
                    <AlertCircle className="h-3.5 w-3.5" />Couldn't send ·
                    <button className="underline" onClick={() => onRetry?.(m.id)}>Retry</button>·
                    <button className="underline" onClick={() => onDiscard?.(m.id)}>Delete</button>
                  </div>
                )}
              </div>
              {!status && (
              <div className="absolute -top-3 right-2 hidden gap-1 rounded-lg border bg-popover p-1 shadow group-hover:flex">
                {(staff || isDm) && <IconBtn title={m.pinned ? 'Unpin' : 'Pin'} onClick={() => act(m.id, m.pinned ? 'unpin' : 'pin')}>{m.pinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}</IconBtn>}
                <IconBtn title="Reply" onClick={() => onReply(m)}><Reply className="h-3.5 w-3.5" /></IconBtn>
                {!mine && !bot && <IconBtn title="Report" onClick={() => setReport(m)}><Flag className="h-3.5 w-3.5" /></IconBtn>}
                {(mine || staff) && <IconBtn title="Delete" onClick={() => act(m.id, 'delete')}><Trash2 className="h-3.5 w-3.5 text-destructive" /></IconBtn>}
              </div>
              )}
            </div>
          );
        })}
      </div>
      {report && <ReportDialog targetId={report.authorId} messageContent={report.content || report.imageUrl} onClose={() => setReport(null)} />}
    </>
  );
}

function IconBtn({ children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button {...props} className="rounded p-1 hover:bg-secondary">{children}</button>;
}
