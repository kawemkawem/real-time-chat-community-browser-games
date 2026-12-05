import { zite } from 'zitejs/db';
import { ZiteError } from 'zitejs/backend';
import type { ProfilesRecordType } from 'zitejs/db';
import { hashText } from './usernameAuth';

export type Profile = ProfilesRecordType;
export const ROLES = ['Owner', 'Co-Owner', 'Admin', 'Mod', 'Temp Mod', 'Member'] as const;
export const rank = (role?: string) => {
  const i = ROLES.indexOf((role || 'Member') as (typeof ROLES)[number]);
  return i < 0 ? 0 : 5 - i;
};
export const isStaff = (p: Profile) => rank(p.role) >= 1;

export const fail = (msg: string): never => {
  throw new ZiteError({ code: 'BAD_REQUEST', message: msg, userFacingMessage: msg });
};

export async function assertIdentityNotBanned(ipAddress?: string, deviceId?: string) {
  if (!ipAddress && !deviceId) return;
  const { records } = await zite.ipBans.findAll({ limit: 2000, fields: ['ipAddress', 'deviceId'] });
  const blocked = records.some((ban) => (deviceId && ban.deviceId === deviceId) || (ipAddress && ban.ipAddress === ipAddress));
  if (blocked) fail('Access blocked: this network or device has been banned from the community.');
}

const DEFAULT_CHANNELS = [
  { name: 'rules', staffPostOnly: true, staffViewOnly: false, position: 1 },
  { name: 'announcements', staffPostOnly: true, staffViewOnly: false, position: 2 },
  { name: 'general', staffPostOnly: false, staffViewOnly: false, position: 3 },
  { name: 'casino', staffPostOnly: false, staffViewOnly: false, position: 4 },
  { name: 'moderation-logs', staffPostOnly: true, staffViewOnly: true, position: 99 },
];

export async function ensureChannels() {
  const { records } = await zite.channels.findAll({ limit: 100 });
  if (records.length) return records;
  const res = await zite.channels.bulkCreate({ records: DEFAULT_CHANNELS.map((c) => ({ ...c, locked: false })) });
  return res.records;
}

export async function channelByName(name: string) {
  return zite.channels.findOne({ filters: { name } });
}

export async function botPost(channelName: string, content: string) {
  const ch = await channelByName(channelName);
  if (!ch) return;
  await zite.messages.create({ record: { content, channelId: ch.id, isBot: true, authorId: 'bot' } });
}

export const log = (content: string) => botPost('moderation-logs', content);

export async function notify(profileIds: string[], text: string, link: string) {
  for (let i = 0; i < profileIds.length; i += 100) {
    await zite.notifications.bulkCreate({
      records: profileIds.slice(i, i + 100).map((userId) => ({ userId, text, link, read: false })),
    });
  }
}

export async function getMe(userId: string, nameHint?: string): Promise<Profile> {
  let me = await zite.profiles.findOne({ filters: { user: userId } });
  if (!me) {
    const { records } = await zite.profiles.findAll({ limit: 1, fields: ['id'] });
    const first = records.length === 0;
    me = await zite.profiles.create({
      record: {
        user: userId,
        displayName: (nameHint || 'shark').replace(/\s+/g, '').slice(0, 24) || 'shark',
        role: first ? 'Owner' : 'Member',
        coins: 100,
        streak: 0,
        agreedTerms: false,
        lastSeen: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      },
    });
    if (first) await ensureChannels();
  }
  // Temp mod expiry
  if (me.role === 'Temp Mod' && me.roleExpires && new Date(me.roleExpires) < new Date()) {
    await zite.profiles.update({ id: me.id, record: { role: 'Member', roleExpires: null } });
    me = { ...me, role: 'Member', roleExpires: undefined };
    await log(`⏰ Temp Mod for **${me.displayName}** expired.`);
  }
  return me;
}

export async function resolveMember(userId?: string, sessionToken?: string, nameHint?: string): Promise<Profile> {
  if (sessionToken) {
    const tokenHash = await hashText(sessionToken);
    const session = await zite.loginSessions.findOne({ filters: { tokenHash } });
    if (session?.profileId && session.expiresAt && new Date(session.expiresAt).getTime() > Date.now()) {
      const member = await zite.profiles.findOne({ id: session.profileId });
      if (member) return member;
    }
  }
  if (userId) return getMe(userId, nameHint);
  return fail('Please sign in to continue.');
}

export async function getActiveMember(userId?: string, sessionToken?: string) {
  const me = await resolveMember(userId, sessionToken);
  if (me.bannedUntil && new Date(me.bannedUntil) > new Date()) fail(`You are banned: ${me.banReason || 'no reason'}`);
  return me;
}

export async function getActiveMe(userId: string) {
  return getActiveMember(userId);
}

export const findByName = async (token: string) => {
  const name = token.replace(/^@/, '').toLowerCase();
  const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id', 'displayName', 'role', 'coins'] });
  return records.find((r) => (r.displayName || '').toLowerCase() === name);
};

export async function applyMod(
  me: Profile,
  target: Profile,
  action: 'mute' | 'unmute' | 'ban' | 'unban' | 'kick',
  minutes: number | undefined,
  reason: string,
) {
  const trusted = me.specialRole === 'Trusted' && !isStaff(me);
  if (trusted) {
    if (action !== 'mute') fail('Trusted members can only mute.');
    if (rank(target.role) > 0) fail('Trusted members can only mute regular members.');
    if (!Number.isInteger(minutes) || (minutes || 0) < 1 || (minutes || 0) > 10) fail('Trusted members can mute for 1–10 minutes only.');
  } else {
    if (!isStaff(me)) fail('Only staff can do that.');
    if (rank(target.role) >= rank(me.role)) fail('You can only moderate users below your role.');
  }
  const until = minutes ? new Date(Date.now() + minutes * 60000).toISOString() : new Date(Date.now() + 100 * 365 * 86400000).toISOString();
  const dur = minutes ? `${minutes}m` : 'permanent';
  let text = '';
  if (action === 'mute') {
    await zite.profiles.update({ id: target.id, record: { mutedUntil: until } });
    text = `🔇 **${target.displayName}** muted by ${me.displayName} (${dur}). Reason: ${reason || 'none'}`;
  } else if (action === 'unmute') {
    await zite.profiles.update({ id: target.id, record: { mutedUntil: null } });
    text = `🔊 **${target.displayName}** unmuted by ${me.displayName}.`;
  } else if (action === 'ban') {
    await zite.profiles.update({ id: target.id, record: { bannedUntil: until, banReason: reason || 'none' } });
    text = `🔨 **${target.displayName}** banned by ${me.displayName} (${dur}). Reason: ${reason || 'none'}`;
    await botPost('general', `Successfully banned ${target.displayName}`);
    const { records: groups } = await zite.groupChats.findAll({ filters: { memberIds: { contains: target.id } }, limit: 200 });
    for (const g of groups) {
      const ids = (g.memberIds || '').split(',').filter((x) => x && x !== target.id);
      if (!ids.length) { await zite.groupChats.delete({ id: g.id }); continue; }
      await zite.groupChats.update({ id: g.id, record: { memberIds: ids.join(','), ownerId: g.ownerId === target.id ? ids[0] : g.ownerId || ids[0] } });
    }
  } else if (action === 'unban') {
    await zite.profiles.update({ id: target.id, record: { bannedUntil: null, banReason: null } });
    text = `✅ **${target.displayName}** unbanned by ${me.displayName}.`;
  } else {
    await zite.profiles.update({
      id: target.id,
      record: { bannedUntil: new Date(Date.now() + 5 * 60000).toISOString(), banReason: `Kicked: ${reason || 'none'}` },
    });
    text = `👢 **${target.displayName}** kicked by ${me.displayName} (5m timeout). Reason: ${reason || 'none'}`;
  }
  await log(text);
  return text;
}

export async function setRole(me: Profile, target: Profile, role: string, minutes?: number) {
  if (rank(me.role) < 3) fail('Only Admins and above can change roles.');
  if (!ROLES.includes(role as (typeof ROLES)[number])) fail('Unknown role.');
  if (role === 'Owner') fail('There can only be one Owner.');
  if (rank(target.role) >= rank(me.role) && me.role !== 'Owner') fail('You cannot change the role of someone at or above you.');
  if (rank(role) >= rank(me.role)) fail('You can only give roles below your own.');
  const expires = role === 'Temp Mod' && minutes ? new Date(Date.now() + minutes * 60000).toISOString() : null;
  await zite.profiles.update({ id: target.id, record: { role, roleExpires: expires } });
  const text = `🎖️ **${target.displayName}** is now **${role}**${expires ? ` (expires in ${minutes}m)` : ''} — set by ${me.displayName}`;
  await log(text);
  await notify([target.id], `Your role was changed to ${role}`, '/chat');
  return text;
}

// ---- Coins ----
// Days roll over at midnight Eastern Time
export const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'America/New_York' });
export const yesterday = () => new Date(Date.parse(`${today()}T12:00:00Z`) - 86400000).toISOString().slice(0, 10);
const roll = () => 25 + Math.floor(Math.random() * 11);

/** Returns profile fields to update for today's visit (empty if already counted). */
export function visitPatch(me: Profile): Record<string, string | number> {
  const t = today();
  if (me.lastVisitDay === t) return {};
  const streak = me.lastVisitDay === yesterday() ? (me.streak || 0) + 1 : 1;
  return { lastVisitDay: t, streak };
}

export async function claimDaily(me: Profile) {
  if (me.lastDaily === today()) fail(`Already claimed today! Come back tomorrow. Streak: ${me.streak || 0} 🔥`);
  const fresh = (await zite.profiles.findOne({ id: me.id }))!;
  const reward = roll();
  const coins = (fresh.coins || 0) + reward;
  await zite.profiles.update({ id: me.id, record: { lastDaily: today(), coins, ...visitPatch(fresh) } });
  return { reward, streak: fresh.streak || 1, coins, text: `🎁 ${me.displayName} claimed **${reward}** coins! (balance ${coins})` };
}

export async function spinDaily(me: Profile) {
  if (me.lastSpin === today()) fail('You already spun today! Come back tomorrow.');
  const fresh = (await zite.profiles.findOne({ id: me.id }))!;
  const reward = roll();
  const coins = (fresh.coins || 0) + reward;
  await zite.profiles.update({ id: me.id, record: { lastSpin: today(), coins } });
  return { reward, coins };
}

const STEAL_COOLDOWN_MIN = 30;
const STEAL_CAP = 250;
export async function steal(me: Profile, target: Profile) {
  if (target.id === me.id) fail("You can't steal from yourself.");
  if (me.lastSteal && Date.now() - new Date(me.lastSteal).getTime() < STEAL_COOLDOWN_MIN * 60000) {
    const left = Math.ceil((STEAL_COOLDOWN_MIN * 60000 - (Date.now() - new Date(me.lastSteal).getTime())) / 60000);
    fail(`Steal cooldown: ${left} more minute(s).`);
  }
  if ((target.coins || 0) < 20) fail(`${target.displayName} is too broke to rob.`);
  const now = new Date().toISOString();
  if (Math.random() < 0.45) {
    const amt = Math.min(Math.floor((target.coins || 0) * (0.1 + Math.random() * 0.15)), STEAL_CAP);
    await zite.profiles.update({ id: me.id, record: { coins: (me.coins || 0) + amt, lastSteal: now } });
    await zite.profiles.update({ id: target.id, record: { coins: (target.coins || 0) - amt } });
    await notify([target.id], `${me.displayName} stole ${amt} coins from you!`, '/chat');
    return `🦈 ${me.displayName} stole **${amt}** coins from ${target.displayName}!`;
  }
  const penalty = Math.min(Math.max(Math.floor((me.coins || 0) * 0.15), 10), 150, me.coins || 0);
  await zite.profiles.update({ id: me.id, record: { coins: (me.coins || 0) - penalty, lastSteal: now } });
  await zite.profiles.update({ id: target.id, record: { coins: (target.coins || 0) + penalty } });
  return `🚨 ${me.displayName} got caught stealing from ${target.displayName} and paid **${penalty}** coins as a fine!`;
}

export async function coinflip(me: Profile, bet: number, pick: string) {
  if (!Number.isFinite(bet) || bet < 1) fail('Bet must be at least 1 coin.');
  if (bet > (me.coins || 0)) fail("You don't have enough coins.");
  const side = Math.random() < 0.5 ? 'heads' : 'tails';
  const win = side === pick.toLowerCase();
  const coins = (me.coins || 0) + (win ? bet : -bet);
  await zite.profiles.update({ id: me.id, record: { coins } });
  return { win, side, coins, text: `🪙 ${me.displayName} bet ${bet} on ${pick} — it landed **${side}**. ${win ? `Won ${bet}!` : `Lost ${bet}.`} (balance ${coins})` };
}
