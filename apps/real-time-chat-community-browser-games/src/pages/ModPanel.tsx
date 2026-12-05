import { useEffect, useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowLeft, Ban, Check, Copy, RefreshCw, Search, ShieldCheck, Snowflake, Trash2 } from 'lucide-react';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Label } from '@project/components/ui/label';
import { Textarea } from '@project/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@project/components/ui/alert-dialog';
import { toast } from 'sonner';
import { channelAdmin, modAction, modPanel, poll, resetUsernamePassword, siteUpdate, type PollOutputType } from '../lib/api';
import { SHOP } from '../lib/catalog';
import { errMsg, rank } from '../lib/shared';
import { UserAvatar, RoleBadge, SpecialBadge } from '../components/chat/UserBits';

type Member = { id: string; displayName?: string; role?: string; specialRole?: string; coins?: number; username?: string; avatarUrl?: string; decoration?: string };
type Word = { id: string; phrase?: string; addedBy?: string };
type Ban = { id: string; profileId?: string; reason?: string };
type Channel = { id: string; name?: string; locked?: boolean };
type Action = 'warn' | 'mute' | 'unmute' | 'kick' | 'ban' | 'unban' | 'deleteMessages' | 'setRole' | 'ipBan' | 'unIpBan' | 'giveCoins' | 'takeCoins' | 'setCoins' | 'giveItem' | 'removeItem' | 'lockdown' | 'unlockAll' | 'announce' | 'unbanAll' | 'clearChannel';
type PanelData = { members: Member[]; words: Word[]; bans: Ban[]; channels: Channel[] };

export default function ModPanel() {
  const [me, setMe] = useState<PollOutputType['me'] | null>(null);
  const [data, setData] = useState<PanelData>({ members: [], words: [], bans: [], channels: [] });
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState('');
  const [phrase, setPhrase] = useState('');
  const [reason, setReason] = useState('');
  const [amount, setAmount] = useState('100');
  const [duration, setDuration] = useState('');
  const [role, setRole] = useState('Member');
  const [badge, setBadge] = useState<string | null>(null);
  const [itemId, setItemId] = useState(SHOP[0]?.id || '');
  const [channelId, setChannelId] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [confirm, setConfirm] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetPassword, setResetPassword] = useState('');
  const [refreshBusy, setRefreshBusy] = useState(false);

  const load = async () => {
    const [state, panel] = await Promise.all([poll({}), modPanel({ action: 'overview' })]);
    setMe(state.me);
    setData({ members: panel.members || [], words: panel.words || [], bans: panel.bans || [], channels: panel.channels || [] });
  };
  useEffect(() => { load().catch((error) => toast.error(errMsg(error))); }, []);
  const level = rank(me?.role);
  const matches = useMemo(() => data.members.filter((member) => `${member.displayName || ''} ${member.username || ''}`.toLowerCase().includes(search.toLowerCase())).slice(0, 100), [data.members, search]);
  const target = data.members.find((member) => member.id === selected);
  const run = async (action: Action, extra: Record<string, unknown> = {}) => {
    setBusy(true);
    try { const result = await modPanel({ action, targetId: selected || undefined, reason, minutes: duration ? Number(duration) : undefined, role, amount: Number(amount), itemId, channelId: channelId || undefined, message: announcement, ...extra }); toast.success(result.message || 'Done.'); await load(); }
    catch (error) { toast.error(errMsg(error)); } finally { setBusy(false); setConfirm(null); }
  };
  const doFilter = async (action: 'addFilter' | 'removeFilter', targetId?: string) => {
    try { const result = await modPanel({ action, phrase, targetId }); toast.success(result.message); setPhrase(''); await load(); } catch (error) { toast.error(errMsg(error)); }
  };
  const reset = async () => {
    if (!selected) return;
    try { const result = await resetUsernamePassword({ targetId: selected }); setResetPassword(result.temporaryPassword); toast.success('Temporary password generated. Copy it and share it privately.'); }
    catch (error) { toast.error(errMsg(error)); }
  };
  const copyPassword = async () => { await navigator.clipboard.writeText(resetPassword); toast.success('Copied.'); };
  const setCommunityBadge = async () => {
    if (!selected) return;
    setBusy(true);
    try {
      const result = await modAction({ targetId: selected, action: 'setSpecial', role: badge ?? target?.specialRole ?? '' });
      toast.success(result.message.replace(/\*\*/g, ''));
      setBadge(null);
      await load();
    } catch (error) { toast.error(errMsg(error)); } finally { setBusy(false); }
  };
  const startSiteRefresh = async () => {
    setRefreshBusy(true);
    try {
      const result = await siteUpdate({ action: 'force' });
      toast.success(result.message || 'Refresh notice sent to visitors.');
    } catch (error) { toast.error(errMsg(error)); } finally { setRefreshBusy(false); }
  };
  const protectedAction = (action: Action) => <Button key={action} size="sm" variant={['ban', 'ipBan', 'deleteMessages'].includes(action) ? 'destructive' : 'outline'} disabled={busy} onClick={() => ['ban', 'ipBan', 'deleteMessages'].includes(action) ? setConfirm(action) : run(action)}>{({ warn: 'Warn', mute: 'Mute', unmute: 'Unmute', kick: 'Kick', ban: 'Ban', unban: 'Unban', deleteMessages: 'Delete recent messages', ipBan: 'IP/device ban' } as Record<string, string>)[action]}</Button>;
  const memberActions: Action[] = ['warn', 'mute', 'unmute', 'kick', 'deleteMessages'];
  if (level >= 3) memberActions.push('ban', 'unban', 'setRole');
  if (level >= 4) memberActions.push('ipBan');

  return <main className="mx-auto max-w-6xl px-4 pb-24 pt-8 sm:px-6">
    <header className="mb-6 flex items-center justify-between gap-4"><div><Link to="/chat" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" /> Back to community</Link><h1 className="mt-2 flex items-center gap-2 font-display text-3xl"><ShieldCheck className="h-7 w-7 text-sky-400" /> Mod panel</h1><p className="text-sm text-muted-foreground">Role: {me?.role || 'Checking…'} · all controls are permission-checked on the server</p></div><div className="rounded-xl border border-sky-400/25 bg-sky-500/10 p-3 text-sky-300"><Snowflake className="h-5 w-5" /></div></header>
    <div className="grid gap-5 lg:grid-cols-[320px_1fr]">
      <section className="rounded-2xl border bg-card/85 p-4"><Label htmlFor="member-search">Find a member</Label><div className="relative mt-2"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input id="member-search" className="pl-9" placeholder="Username or display name" value={search} onChange={(event) => setSearch(event.target.value)} /></div><div className="mt-3 max-h-[55vh] space-y-1 overflow-y-auto">{matches.map((member) => <button key={member.id} onClick={() => setSelected(member.id)} className={`flex w-full items-center gap-3 rounded-lg p-2 text-left ${selected === member.id ? 'bg-accent' : 'hover:bg-secondary/60'}`}><UserAvatar url={member.avatarUrl} name={member.displayName} deco={member.decoration} className="h-9 w-9"/><span className="min-w-0 flex-1"><span className="block truncate text-sm">{member.displayName}</span><span className="flex flex-wrap items-center gap-1 text-xs text-muted-foreground"><RoleBadge role={member.role}/><SpecialBadge role={member.specialRole}/><span>{member.coins || 0} coins</span></span></span></button>)}{matches.length === 0 && <p className="p-4 text-sm text-muted-foreground">No matching members.</p>}</div></section>
      <div className="space-y-5">
        <section className="rounded-2xl border bg-card/85 p-5"><h2 className="font-semibold">Member actions {target && <span className="text-muted-foreground">· {target.displayName}</span>}</h2>{!target ? <p className="mt-2 text-sm text-muted-foreground">Choose a member to see available actions.</p> : <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2"><div><Label>Reason (optional)</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason for the action" /></div><div><Label>Mute/ban duration in minutes</Label><Input type="number" min="1" value={duration} onChange={(e) => setDuration(e.target.value)} placeholder="Leave empty for permanent ban" /></div></div>
          <div className="mt-4 flex flex-wrap gap-2">{memberActions.filter((a) => a !== 'setRole').map(protectedAction)}</div>
          {level >= 3 && <div className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4"><div><Label>Change role</Label><select className="mt-1 h-10 rounded-md border bg-background px-3 text-sm" value={role} onChange={(e) => setRole(e.target.value)}>{['Member', 'Temp Mod', 'Mod', 'Admin', 'Co-Owner'].map((item) => <option key={item}>{item}</option>)}</select></div><Button size="sm" variant="outline" onClick={() => run('setRole')} disabled={busy}>Set role</Button>{level >= 3 && target.username && <Button size="sm" variant="outline" onClick={reset}>Reset username password</Button>}</div>}
          {level >= 5 && <div className="mt-4 flex flex-wrap items-end gap-2 border-t pt-4"><div><Label>Community badge</Label><select className="mt-1 h-10 rounded-md border bg-background px-3 text-sm" value={badge ?? target.specialRole ?? ''} onChange={(e) => setBadge(e.target.value)}><option value="">No badge</option>{['Tester', 'Beta Tester', 'OG', 'Trusted', 'Content Creator'].map((item) => <option key={item} value={item}>{item}</option>)}</select></div><Button size="sm" variant="outline" onClick={setCommunityBadge} disabled={busy}>{(badge ?? target.specialRole) ? 'Set badge' : 'Remove badge'}</Button></div>}
          {level >= 4 && <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2"><div className="flex items-end gap-2"><div className="flex-1"><Label>Coins to add/take</Label><Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} /></div><Button size="sm" onClick={() => run('giveCoins')}>Give</Button><Button size="sm" variant="outline" onClick={() => run('takeCoins')}>Take</Button></div><div><Label>Clear channel messages</Label><div className="mt-1 flex gap-2"><select className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" value={channelId} onChange={(e) => setChannelId(e.target.value)}><option value="">Choose channel</option>{data.channels.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}</option>)}</select><Button size="sm" variant="outline" disabled={!channelId} onClick={() => setConfirm('clearChannel')}>Clear</Button></div></div></div>}
          {level >= 5 && <div className="mt-4 grid gap-3 border-t pt-4 sm:grid-cols-2"><div><Label>Owner coin balance</Label><div className="mt-1 flex gap-2"><Input type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} /><Button onClick={() => run('setCoins')}>Set coins</Button></div></div><div><Label>Give or remove store item</Label><div className="mt-1 flex gap-2"><select className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" value={itemId} onChange={(e) => setItemId(e.target.value)}>{SHOP.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><Button size="sm" onClick={() => run('giveItem')}>Give</Button><Button size="sm" variant="outline" onClick={() => run('removeItem')}>Remove</Button></div></div></div>}
          {resetPassword && <div className="mt-4 flex items-center gap-2 rounded-lg border bg-muted p-3"><code className="flex-1 select-all">{resetPassword}</code><Button size="sm" variant="outline" onClick={copyPassword}><Copy className="mr-1 h-4 w-4"/>Copy</Button><Button size="sm" variant="ghost" onClick={() => setResetPassword('')}>Hide</Button></div>}
        </>}</section>
        {level >= 3 && <section className="rounded-2xl border bg-card/85 p-5"><h2 className="font-semibold">Channel access</h2><p className="mt-1 text-sm text-muted-foreground">Lock or reopen a chat channel.</p><div className="mt-3 flex gap-2"><select className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" value={channelId} onChange={(e) => setChannelId(e.target.value)}><option value="">Choose channel</option>{data.channels.map((channel) => <option key={channel.id} value={channel.id}>{channel.name}{channel.locked ? ' · locked' : ''}</option>)}</select><Button variant="outline" disabled={!channelId || busy} onClick={async () => { const channel = data.channels.find((item) => item.id === channelId); try { await channelAdmin({ action: channel?.locked ? 'unlock' : 'lock', id: channelId }); toast.success(channel?.locked ? 'Channel unlocked.' : 'Channel locked.'); await load(); } catch (error) { toast.error(errMsg(error)); } }}>{data.channels.find((item) => item.id === channelId)?.locked ? 'Unlock' : 'Lock'}</Button></div></section>}
        {level >= 3 && <section className="rounded-2xl border bg-card/85 p-5"><h2 className="font-semibold">Word filter</h2><p className="mt-1 text-sm text-muted-foreground">New messages in channels, DMs and group chats are filtered, ignoring capitalization.</p><div className="mt-3 flex gap-2"><Input maxLength={100} value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="Add a word or sentence" onKeyDown={(e) => e.key === 'Enter' && phrase.trim() && doFilter('addFilter')} /><Button disabled={!phrase.trim()} onClick={() => doFilter('addFilter')}>Add</Button></div><div className="mt-3 divide-y">{data.words.map((word) => <div key={word.id} className="flex items-center gap-3 py-2 text-sm"><span className="flex-1">{word.phrase}</span><span className="text-xs text-muted-foreground">{word.addedBy}</span><Button size="icon" variant="ghost" aria-label="Remove filter phrase" onClick={() => doFilter('removeFilter', word.id)}><Trash2 className="h-4 w-4"/></Button></div>)}</div></section>}
        {level >= 4 && data.bans.length > 0 && <section className="rounded-2xl border bg-card/85 p-5"><h2 className="font-semibold">IP/device bans</h2>{data.bans.map((ban) => <div key={ban.id} className="flex items-center gap-3 border-t py-2 text-sm"><span className="flex-1">{data.members.find((m) => m.id === ban.profileId)?.displayName || 'Member'} · {ban.reason || 'No reason'}</span><Button size="sm" variant="outline" onClick={() => run('unIpBan', { targetId: ban.id })}>Remove ban</Button></div>)}</section>}
        {level >= 5 && <section className="rounded-2xl border bg-card/85 p-5"><h2 className="font-semibold">Owner server controls</h2><div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-secondary/40 p-4"><div><Label>Force site refresh</Label><p className="mt-1 text-xs text-muted-foreground">Visitors see a five-second countdown before their pages reload.</p></div><Button onClick={startSiteRefresh} disabled={refreshBusy}><RefreshCw className={`mr-2 h-4 w-4 ${refreshBusy ? 'animate-spin' : ''}`} />{refreshBusy ? 'Sending notice…' : 'Refresh everyone'}</Button></div><div className="mt-3 grid gap-3 sm:grid-cols-2"><div className="flex gap-2"><Button variant="destructive" onClick={() => setConfirm('lockdown')}><Ban className="mr-2 h-4 w-4"/>Lock all channels</Button><Button variant="outline" onClick={() => run('unlockAll')}><Check className="mr-2 h-4 w-4"/>Unlock all</Button></div><Button variant="outline" onClick={() => setConfirm('unbanAll')}>Unban everyone</Button><div className="sm:col-span-2"><Label>Post announcement to every channel</Label><div className="mt-1 flex gap-2"><Textarea value={announcement} onChange={(e) => setAnnouncement(e.target.value)} maxLength={1000} placeholder="Community announcement"/><Button disabled={!announcement.trim()} onClick={() => run('announce')}>Post</Button></div></div></div></section>}
      </div>
    </div>
    <AlertDialog open={!!confirm} onOpenChange={(open) => !open && setConfirm(null)}><AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Confirm moderation action</AlertDialogTitle><AlertDialogDescription>{confirm === 'lockdown' ? 'This locks all channels until you unlock them.' : confirm === 'unbanAll' ? 'This will remove all account bans.' : confirm === 'clearChannel' ? `This deletes messages from ${data.channels.find((c) => c.id === channelId)?.name || 'the selected channel'}.` : confirm === 'ipBan' ? 'This bans the account and blocks its last recorded IP address and device. Shared networks can affect other people using that same IP.' : confirm === 'deleteMessages' ? `Delete the recent messages from ${target?.displayName}?` : `Ban ${target?.displayName}?`}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => confirm && run(confirm)}>{busy ? 'Working…' : 'Confirm'}</AlertDialogAction></AlertDialogFooter></AlertDialogContent></AlertDialog>
  </main>;
}
