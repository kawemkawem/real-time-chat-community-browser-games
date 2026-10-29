import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { poll, type PollOutputType } from 'zitejs/api';
import { toast } from 'sonner';
import { Menu, Users } from 'lucide-react';
import { Sheet, SheetContent } from '@project/components/ui/sheet';
import ChannelSidebar from '../components/chat/ChannelSidebar';
import MessageList from '../components/chat/MessageList';
import Composer from '../components/chat/Composer';
import OnlineSidebar from '../components/chat/OnlineSidebar';
import UserDialog from '../components/chat/UserDialog';
import { errMsg } from '../lib/shared';

export type ChatData = PollOutputType;
export type ProfileLite = ChatData['profiles'][number];

export default function Chat() {
  const [params, setParams] = useSearchParams();
  const dmWith = params.get('dm') || undefined;
  const [data, setData] = useState<ChatData | null>(null);
  const [viewUser, setViewUser] = useState<string | null>(null);
  const [replyTo, setReplyTo] = useState<ChatData['messages'][number] | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [usersOpen, setUsersOpen] = useState(false);
  const active = useRef(true);
  const channelId = params.get('channel') || (!dmWith ? data?.channels[0]?.id : undefined);

  useEffect(() => {
    const mark = () => { active.current = true; };
    window.addEventListener('mousemove', mark);
    window.addEventListener('keydown', mark);
    return () => { window.removeEventListener('mousemove', mark); window.removeEventListener('keydown', mark); };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const r = await poll({ channelId, dmWith, active: active.current });
      active.current = false;
      setData(r);
    } catch (e) {
      const m = errMsg(e);
      if (/banned/i.test(m)) window.location.reload();
    }
  }, [channelId, dmWith]);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 2500);
    return () => clearInterval(t);
  }, [refresh]);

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

  const profiles = useMemo(() => new Map((data?.profiles || []).map((p) => [p.id, p])), [data?.profiles]);
  const go = (p: { channel?: string; dm?: string }) => { setParams(p.dm ? { dm: p.dm } : { channel: p.channel! }); setNavOpen(false); };

  if (!data) return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading chat…</div>;
  const channel = data.channels.find((c) => c.id === channelId);
  const dmUser = dmWith ? profiles.get(dmWith) : undefined;

  const side = <ChannelSidebar data={data} channelId={channel?.id} dmWith={dmWith} profiles={profiles} go={go} refresh={refresh} />;
  const online = <OnlineSidebar data={data} onSelect={(id) => setViewUser(id)} />;

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-64 shrink-0 border-r bg-sidebar/80 backdrop-blur md:block">{side}</aside>
      <Sheet open={navOpen} onOpenChange={setNavOpen}><SheetContent side="left" className="w-72 p-0">{side}</SheetContent></Sheet>
      <Sheet open={usersOpen} onOpenChange={setUsersOpen}><SheetContent side="right" className="w-72 p-0">{online}</SheetContent></Sheet>
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center gap-3 border-b bg-background/60 px-4 backdrop-blur">
          <button className="md:hidden" onClick={() => setNavOpen(true)}><Menu className="h-5 w-5" /></button>
          <h2 className="truncate font-semibold">
            {dmUser ? `@ ${dmUser.displayName}` : `# ${channel?.name || ''}`}
            {channel?.locked && <span className="ml-2 text-xs text-amber-300">🔒 locked</span>}
            {channel?.staffPostOnly && <span className="ml-2 text-xs text-muted-foreground">staff post only</span>}
          </h2>
          <button className="ml-auto lg:hidden" onClick={() => setUsersOpen(true)}><Users className="h-5 w-5" /></button>
        </header>
        <MessageList data={data} profiles={profiles} onUser={setViewUser} refresh={refresh} isDm={!!dmWith} onReply={setReplyTo} />
        <Composer channelId={dmWith ? undefined : channel?.id} dmWith={dmWith} placeholder={dmUser ? `Message @${dmUser.displayName}` : `Message #${channel?.name || ''} — type /help for commands`} refresh={refresh} replyTo={replyTo ? { id: replyTo.id, name: replyTo.isBot ? 'TralaBot' : profiles.get(replyTo.authorId || '')?.displayName || 'user', text: replyTo.content || '[image]' } : null} clearReply={() => setReplyTo(null)} />
      </section>
      <aside className="hidden w-60 shrink-0 border-l bg-sidebar/60 backdrop-blur lg:block">{online}</aside>
      {viewUser && <UserDialog id={viewUser} me={data.me} blocked={data.blocked} onClose={() => setViewUser(null)} onDm={(id) => { setViewUser(null); go({ dm: id }); }} refresh={refresh} />}
    </div>
  );
}
