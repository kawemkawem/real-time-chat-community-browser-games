import { useEffect, useState } from 'react';
import { getProfile, modAction, updateProfile, resetUsernamePassword, type GetProfileOutputType, type PollOutputType } from '../../lib/api';
import { Dialog, DialogContent, DialogTitle } from '@project/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@project/components/ui/alert-dialog';
import { Button } from '@project/components/ui/button';
import { Input } from '@project/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@project/components/ui/select';
import { MessageCircle, Ban, Flag, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { errMsg, rank, ROLES } from '../../lib/shared';
import { UserAvatar, Badges, nameColor } from './UserBits';
import ReportDialog from './ReportDialog';

type Props = { id: string; me: PollOutputType['me']; blocked: string[]; onClose: () => void; onDm: (id: string) => void; refresh: () => void };

export default function UserDialog({ id, me, blocked, onClose, onDm, refresh }: Props) {
  const [p, setP] = useState<GetProfileOutputType | null>(null);
  const [reason, setReason] = useState('');
  const [minutes, setMinutes] = useState('');
  const [role, setRole] = useState<string>('');
  const [badgeRole, setBadgeRole] = useState('');
  const [reporting, setReporting] = useState(false);
  const [temporaryPassword, setTemporaryPassword] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmBan, setConfirmBan] = useState(false);
  const load = () => getProfile({ id }).then((r) => { setP(r); setRole(r.role || 'Member'); setBadgeRole(r.specialRole || ''); }).catch((e) => toast.error(errMsg(e)));
  useEffect(() => { load(); }, [id]);

  const myRank = rank(me.role);
  const self = id === me.id;
  const canMod = !self && p && myRank >= 1 && rank(p.role) < myRank;
  const canTrustedMute = !self && p && me.specialRole === 'Trusted' && myRank === 0 && rank(p.role) === 0;
  const canRole = !self && p && myRank >= 3 && (rank(p.role) < myRank || me.role === 'Owner');
  const canReset = Boolean(!self && p?.username && myRank >= 3 && rank(p.role) < myRank);
  const isBlocked = blocked.includes(id);
  const mins = Number(minutes) > 0 ? Number(minutes) : undefined;
  const resetPassword = async () => {
    try { const result = await resetUsernamePassword({ targetId: id }); setTemporaryPassword(result.temporaryPassword); setConfirmReset(false); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const mod = async (action: 'mute' | 'unmute' | 'ban' | 'unban' | 'kick' | 'setRole' | 'setSpecial') => {
    try { const r = await modAction({ targetId: id, action, reason, minutes: mins, role: action === 'setSpecial' ? badgeRole : role }); toast.success(r.message.replace(/\*\*/g, '')); load(); refresh(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto p-0">
        {!p ? <div className="flex h-60 items-center justify-center"><Loader2 className="animate-spin" /></div> : (
          <>
            <div className="h-28 rounded-t-lg bg-gradient-to-r from-primary/40 to-accent bg-cover bg-center" style={p.bannerUrl ? { backgroundImage: `url(${p.bannerUrl})` } : undefined} />
            <div className="px-6 pb-6">
              <UserAvatar url={p.avatarUrl} name={p.displayName} className="-mt-10 h-20 w-20 border-4 border-background text-2xl" deco={p.decoration} />
              <DialogTitle className="mt-2 flex items-center gap-2 text-xl"><span className={nameColor(p.profileColor)}>{p.displayName}</span> <Badges p={p} /></DialogTitle>
              {p.roleExpires && <p className="text-xs text-muted-foreground">Temp Mod until {new Date(p.roleExpires).toLocaleString()}</p>}
              <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">{p.bio || 'No bio yet.'}</p>
              <p className="mt-2 text-sm">🪙 {p.coins ?? 0} coins · 🔥 {p.streak ?? 0} day streak</p>
              {p.mutedUntil && new Date(p.mutedUntil) > new Date() && <p className="text-xs text-amber-300">Muted until {new Date(p.mutedUntil).toLocaleString()}</p>}
              {!self && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <Button size="sm" disabled={isBlocked} onClick={() => onDm(id)}><MessageCircle className="mr-1 h-4 w-4" />Message</Button>
                  <Button size="sm" variant="outline" onClick={async () => { await updateProfile(isBlocked ? { unblock: id } : { block: id }); toast.success(isBlocked ? 'Unblocked' : 'Blocked'); refresh(); }}>
                    <Ban className="mr-1 h-4 w-4" />{isBlocked ? 'Unblock' : 'Block'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => setReporting(true)}><Flag className="mr-1 h-4 w-4" />Report</Button>
                </div>
              )}
              {(canMod || canTrustedMute) && (
                <div className="mt-5 space-y-2 rounded-xl border bg-secondary/40 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{canTrustedMute ? 'Trusted moderation · mute only' : 'Moderation'}</div>
                  <div className="flex gap-2">
                    <Input placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} />
                    <Input placeholder="Minutes" className="w-24" type="number" min={canTrustedMute ? 1 : undefined} max={canTrustedMute ? 10 : undefined} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="secondary" onClick={() => mod('mute')}>Mute</Button>
                    {canMod && <>
                      <Button size="sm" variant="secondary" onClick={() => mod('unmute')}>Unmute</Button>
                      <Button size="sm" variant="secondary" onClick={() => mod('kick')}>Kick</Button>
                      {myRank >= 3 && <Button size="sm" variant="destructive" onClick={() => setConfirmBan(true)}>Ban</Button>}
                      {myRank >= 3 && <Button size="sm" variant="outline" onClick={() => mod('unban')}>Unban</Button>}
                    </>}
                  </div>
                  <p className="text-[11px] text-muted-foreground">{canTrustedMute ? 'Trusted members can mute regular members for 1–10 minutes only.' : 'Leave minutes empty for a permanent mute. Kick = 5 minute timeout.'}</p>
                </div>
              )}
              {me.role === 'Owner' && !self && (
                <div className="mt-3 space-y-2 rounded-xl border bg-secondary/40 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Community badge</div>
                  <div className="flex gap-2">
                    <select className="h-10 min-w-0 flex-1 rounded-md border bg-background px-3 text-sm" value={badgeRole} onChange={(e) => setBadgeRole(e.target.value)}>
                      <option value="">No badge</option>{['Tester', 'Beta Tester', 'OG', 'Trusted', 'Content Creator'].map((item) => <option key={item} value={item}>{item}</option>)}
                    </select>
                    <Button size="sm" onClick={() => mod('setSpecial')}>{badgeRole ? 'Set badge' : 'Remove badge'}</Button>
                  </div>
                </div>
              )}
              {canReset && <div className="mt-3 rounded-xl border bg-secondary/40 p-3">
                <Button size="sm" variant="outline" onClick={() => setConfirmReset(true)}>Reset username password</Button>
                {temporaryPassword && <div className="mt-3 space-y-2 text-sm"><p>Temporary password for <strong>{p.username}</strong> (shown once):</p><div className="flex items-center gap-2"><code className="break-all rounded bg-background px-2 py-1">{temporaryPassword}</code><Button size="sm" variant="ghost" onClick={async () => { try { await navigator.clipboard.writeText(temporaryPassword); toast.success('Temporary password copied'); } catch { toast.error('Could not copy password'); } }}>Copy</Button></div><p className="text-xs text-muted-foreground">Share it privately. They can change it in Settings after signing in.</p></div>}
              </div>}
              {canRole && (
                <div className="mt-3 space-y-2 rounded-xl border bg-secondary/40 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Role</div>
                  <div className="flex gap-2">
                    <Select value={role} onValueChange={setRole}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{ROLES.filter((r) => rank(r) < myRank).map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                    </Select>
                    <Button size="sm" onClick={() => mod('setRole')}>Set</Button>
                  </div>
                  {role === 'Temp Mod' && <p className="text-[11px] text-muted-foreground">Uses the Minutes box above as the expiry (e.g. 1440 = 1 day).</p>}
                </div>
              )}
            </div>
          </>
        )}
        {reporting && <ReportDialog targetId={id} onClose={() => setReporting(false)} />}
      </DialogContent>
      <AlertDialog open={confirmBan} onOpenChange={setConfirmBan}>
        <AlertDialogContent><AlertDialogHeader><AlertDialogTitle>Ban {p?.displayName}?</AlertDialogTitle><AlertDialogDescription>{reason || 'No reason entered.'} {minutes ? `Duration: ${minutes} minutes.` : 'Without a duration, the ban is permanent.'}</AlertDialogDescription></AlertDialogHeader><AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={() => { setConfirmBan(false); void mod('ban'); }}>Ban member</AlertDialogAction></AlertDialogFooter></AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirmReset} onOpenChange={setConfirmReset}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Reset {p?.username}’s password?</AlertDialogTitle><AlertDialogDescription>This signs them out on all devices and creates a temporary password. You’ll need to share it with them privately.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter><AlertDialogCancel>Cancel</AlertDialogCancel><AlertDialogAction onClick={resetPassword}>Reset password</AlertDialogAction></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}
