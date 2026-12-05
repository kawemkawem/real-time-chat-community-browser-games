import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { poll, sendMessage, type PollOutputType } from '../lib/api';
import { toast } from 'sonner';
import { Menu, Users } from 'lucide-react';
import { Sheet, SheetContent } from '@project/components/ui/sheet';
import ChannelSidebar from '../components/chat/ChannelSidebar';
import MessageList from '../components/chat/MessageList';
import Composer from '../components/chat/Composer';
import OnlineSidebar from '../components/chat/OnlineSidebar';
import UserDialog from '../components/chat/UserDialog';
import StreakPanel from '../components/chat/StreakPanel';
import { GroupIcon, GroupSettingsDialog, type Group } from '../components/chat/GroupDialogs';
import { errMsg } from '../lib/shared';
import { useLiveMessages } from '../hooks/useLiveMessages';
import { isConfirmed, mergeLive, mergePoll, pendingToMsg, type Msg, type Pending } from '../lib/liveChat';

export type ChatData = PollOutputType;
export type ProfileLite = ChatData['profiles'][number];

export default function Chat() {
  const params = useSearch({ from: '/_app/chat' });
  const navigate = useNavigate();
  const dmWith = params.dm || undefined;
  const groupId = params.group || undefined;
  const [historyLimit, setHistoryLimit] = useState(100);
  const [groupOpen, setGroupOpen] = useState(false);
  const [data, setData] = useState<ChatData | null>(null);
  const [cache, setCache] = useState<Record<string, Msg[]>>({});
  const [pending, setPending] = useState<Pending[]>([]);
  const [viewUser, setViewUser] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<Msg | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const active = useRef(true);
  const channelId = params.channel || (!dmWith && !groupId ? data?.channels[0]?.id : undefined);
  const key = dmWith ? `dm:${dmWith}` : groupId ? `group:${groupId}` : channelId ? `channel:${channelId}` : '';
  const target = useMemo(() => ({ channelId: dmWith || groupId ? undefined : channelId, dmWith, groupId }), [channelId, dmWith, groupId]);

  useEffect(() => {
    const mark = () => { active.current = true; };
    window.addEventListener('mousemove', mark);
    window.addEventListener('keydown', mark);
    return () => { window.removeEventListener('mousemove', mark); window.removeEventListener('keydown', mark); };
  }, []);

  const refresh = useCallback(async () => {
    const reqKey = key;
    try {
      const r = await poll({ ...target, historyLimit, active: active.current });
      active.current = false;
      if (reqKey) setCache((c) => ({ ...c, [reqKey]: mergePoll(r.messages, c[reqKey]) }));
      setData(r);
    } catch (e) {
      const m = errMsg(e);
      if (/banned/i.test(m)) window.location.reload();
    }
  }, [key, target, historyLimit]);
  useEffect(() => { setHistoryLimit(100); }, [key]);

  // Background sync: every 5s while visible, 30s when hidden, instant catch-up on return
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const loop = async () => { await refresh(); t = setTimeout(loop, document.hidden ? 30000 : 5000); };
    const onVis = () => { if (!document.hidden) { clearTimeout(t); loop(); } };
    loop();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', onVis); };
  }, [refresh]);

  const cacheRef = useRef(cache); cacheRef.current = cache;
  useLiveMessages(target, key, () => cacheRef.current[key] || [], (k, msgs) => setCache((c) => ({ ...c, [k]: mergeLive(c[k], msgs) })));

  const prevNotif = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!data) return;
    for (const n of data.notifications) {
      if (prevNotif.current.size && !prevNotif.current.has(n.id)) {
        const m = (n.text || '').match(/^(📣 Mention|↩️ Reply) · (.+?): "([\s\S]*)"$/);
        if (m) toast(`${m[1].includes('Reply') ? '↩️ Reply' : '📣 Mention'} from ${m[2]}`, { description: m[3], duration: 6000 });
        else toast(n.text || 'New notification');
      }
    }
    prevNotif.current = new Set(data.notifications.map((n) => n.id).concat('init'));
  }, [data]);

  const deliver = (p: Pending) => {
    sendMessage({ ...p.target, content: p.content, imageUrl: p.imageUrl, replyToId: p.replyToId })
      .then(() => setPending((ps) => ps.filter((x) => x.tempId !== p.tempId)))
      .catch((e) => { setPending((ps) => ps.map((x) => (x.tempId === p.tempId ? { ...x, status: 'failed' } : x))); toast.error(errMsg(e)); });
  };
  const onSend = (m: { content: string; imageUrl?: string; replyToId?: string }) => {
    const p: Pending = { ...m, tempId: `pending-${Date.now()}-${Math.random()}`, key, at: Date.now(), target, status: 'sending' };
    setPending((ps) => [...ps, p]);
    deliver(p);
  };
  const retry = (id: string) => {
    const p = pending.find((x) => x.tempId === id);
    if (!p) return;
    const next = { ...p, status: 'sending' as const, at: Date.now() };
    setPending((ps) => ps.map((x) => (x.tempId === id ? next : x)));
    deliver(next);
  };
  const discard = (id: string) => setPending((ps) => ps.filter((x) => x.tempId !== id));

  const profiles = useMemo(() => new Map<string, ProfileLite>(((data?.profiles || []) as ProfileLite[]).map((p) => [p.id, p] as const)), [data?.profiles]);
  const go = (p: { channel?: string; dm?: string; group?: string }) => { void navigate({ to: '/chat', search: p.dm ? { dm: p.dm } : p.group ? { group: p.group } : { channel: p.channel! } }); setNavOpen(false); };

  const real = cache[key] || [];
  const mine = data ? pending.filter((p) => p.key === key && !(p.status === 'sending' && isConfirmed(p, real, data.me.id))) : [];
  const messages = data ? [...real, ...mine.map((p) => pendingToMsg(p, data.me.id))] : [];
  const pendingState = Object.fromEntries(mine.map((p) => [p.tempId, p.status]));

  if (!data) return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading chat…</div>;
  const view = { ...data, messages };
  const channel = data.channels.find((c) => c.id === channelId);
  const dmUser = dmWith ? profiles.get(dmWith) : undefined;
  const group = groupId ? (data.groups as Group[]).find((g) => g.id === groupId) : undefined;

  const side = <ChannelSidebar data={data} channelId={channel?.id} dmWith={dmWith} groupId={groupId} profiles={profiles} go={go} refresh={refresh} />;
  const online = <OnlineSidebar data={data} onSelect={(id) => setViewUser(id)} />;

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar/80 backdrop-blur md:block">{side}</aside>
      <Sheet open={navOpen} onOpenChange={setNavOpen}><SheetContent side="left" className="w-72 p-0">{side}</SheetContent></Sheet>
      <Sheet open={usersOpen} onOpenChange={setUsersOpen}><SheetContent side="right" className="w-72 p-0">{online}</SheetContent></Sheet>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b bg-background/60 px-4 backdrop-blur">
          <button className="md:hidden" onClick={() => setNavOpen(true)}><Menu className="h-5 w-5" /></button>
          {group ? (
            <button className="flex min-w-0 items-center gap-2 font-semibold hover:underline" onClick={() => setGroupOpen(true)}>
              <GroupIcon g={group} /><span className="truncate">{group.name}</span><span className="text-xs font-normal text-muted-foreground">{group.members.length} members</span>
            </button>
          ) : groupId ? <h2 className="text-muted-foreground">Group not found</h2> : (
          <h2 className="truncate font-semibold">
            {dmUser ? `@ ${dmUser.displayName}` : `# ${channel?.name || ''}`}
            {channel?.locked && <span className="ml-2 text-xs text-amber-300">🔒 locked</span>}
            {channel?.staffPostOnly && <span className="ml-2 text-xs text-muted-foreground">staff post only</span>}
          </h2>
          )}
          <div className="ml-auto"><StreakPanel r={data.rewards} refresh={refresh} /></div>
          <button className="lg:hidden" onClick={() => setUsersOpen(true)}><Users className="h-5 w-5" /></button>
        </header>
        <MessageList data={view} profiles={profiles} onUser={setViewUser} refresh={refresh} isDm={!!dmWith} onReply={setReplyTo} onLoadOlder={() => setHistoryLimit((n) => n + 100)} pending={pendingState} onRetry={retry} onDiscard={discard} />
        <Composer channelId={dmWith || groupId ? undefined : channel?.id} dmWith={dmWith} groupId={group?.id} placeholder={group ? `Message ${group.name}` : dmUser ? `Message @${dmUser.displayName}` : `Message #${channel?.name || ''} — type /help for commands`} refresh={refresh} onSend={onSend} replyTo={replyTo ? { id: replyTo.id, name: replyTo.isBot ? 'TBot' : profiles.get(replyTo.authorId || '')?.displayName || 'user', text: replyTo.content || '[image]' } : null} clearReply={() => setReplyTo(null)} />
      </section>
      <aside className="hidden w-60 shrink-0 border-l bg-sidebar/60 backdrop-blur lg:block">{online}</aside>
      {group && groupOpen && <GroupSettingsDialog key={group.id} g={group} data={data} profiles={profiles} refresh={refresh} onClose={() => setGroupOpen(false)} onGone={() => { setGroupOpen(false); go({ channel: data.channels[0]?.id }); }} />}
      {viewUser && <UserDialog id={viewUser} me={data.me} blocked={data.blocked} onClose={() => setViewUser(null)} onDm={(id) => { setViewUser(null); go({ dm: id }); }} refresh={refresh} />}
    </div>
  );
}
