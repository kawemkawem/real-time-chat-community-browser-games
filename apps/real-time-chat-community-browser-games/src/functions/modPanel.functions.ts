import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { SHOP } from '../lib/catalog';
import { applyMod, botPost, fail, getActiveMember, log, notify, rank, setRole } from '../lib/server';

const actions = ['overview', 'addFilter', 'removeFilter', 'warn', 'mute', 'unmute', 'kick', 'ban', 'unban', 'deleteMessages', 'setRole', 'ipBan', 'unIpBan', 'giveCoins', 'takeCoins', 'setCoins', 'giveItem', 'removeItem', 'lockdown', 'unlockAll', 'announce', 'unbanAll', 'clearChannel'] as const;
export const modPanel = publicFn({
  method: 'POST',
  description: 'Loads staff tools and performs role-checked moderation actions',
})
  .validator(z.object({
    sessionToken: z.string().optional(), action: z.enum(actions), targetId: z.string().optional(), phrase: z.string().optional(),
    reason: z.string().optional(), minutes: z.number().optional(), role: z.string().optional(), amount: z.number().optional(),
    itemId: z.string().optional(), message: z.string().optional(), channelId: z.string().optional(),
  }))
  .handler(async ({ data: input, context }): Promise<any> => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const rankMe = rank(me.role);
    const requireRank = (level: number) => { if (rankMe < level) fail('You do not have permission for that tool.'); };
    const target = async () => {
      if (!input.targetId) fail('Choose a member first.');
      const record = await zite.profiles.findOne({ id: input.targetId });
      if (!record) fail('Member not found.');
      if (me.role !== 'Owner' && rank(record!.role) >= rankMe) fail('You can only take action on members below your role.');
      return record!;
    };
    if (input.action === 'overview') {
      requireRank(1);
      const [{ records: members }, { records: words }, { records: bans }] = await Promise.all([
        zite.profiles.findAll({ limit: 2000, fields: ['id', 'displayName', 'role', 'coins', 'username', 'avatarUrl', 'decoration', 'specialRole', 'bannedUntil', 'mutedUntil'] }),
        rankMe >= 3 ? zite.filteredWords.findAll({ sort: [{ field: 'phrase', direction: 'asc' }], limit: 500 }) : Promise.resolve({ records: [] }),
        rankMe >= 4 ? zite.ipBans.findAll({ sort: [{ field: 'created', direction: 'desc' }], limit: 200 }) : Promise.resolve({ records: [] }),
      ]);
      const { records: channels } = await zite.channels.findAll({ limit: 2000, fields: ['id', 'name', 'locked'] });
      return { members, words, bans, channels, message: '' };
    }
    if (input.action === 'addFilter') {
      requireRank(3);
      const phrase = (input.phrase || '').trim();
      if (phrase.length < 2 || phrase.length > 100) fail('Filter entries must be 2–100 characters.');
      const { records } = await zite.filteredWords.findAll({ limit: 2000, fields: ['id', 'phrase'] });
      if (records.some((row) => row.phrase?.toLocaleLowerCase() === phrase.toLocaleLowerCase())) fail('That phrase is already filtered.');
      await zite.filteredWords.create({ record: { phrase, addedBy: me.displayName || me.id } });
      await log(`🚫 ${me.displayName} added a word-filter phrase.`);
      return { message: 'Filter phrase added.' };
    }
    if (input.action === 'removeFilter') {
      requireRank(3);
      if (!input.targetId) fail('Choose a filter phrase.');
      await zite.filteredWords.delete({ id: input.targetId! });
      await log(`🚫 ${me.displayName} removed a word-filter phrase.`);
      return { message: 'Filter phrase removed.' };
    }
    if (input.action === 'lockdown' || input.action === 'unlockAll') {
      requireRank(5);
      const { records } = await zite.channels.findAll({ limit: 2000 });
      for (const channel of records) await zite.channels.update({ id: channel.id, record: { locked: input.action === 'lockdown' } });
      const message = input.action === 'lockdown' ? '🔒 Community lockdown enabled.' : '🔓 Community lockdown lifted.';
      await log(`${message} — ${me.displayName}`);
      return { message };
    }
    if (input.action === 'announce') {
      requireRank(5);
      const text = (input.message || '').trim().slice(0, 1000);
      if (!text) fail('Write an announcement first.');
      const { records: channels } = await zite.channels.findAll({ limit: 2000 });
      for (const channel of channels) await botPost(channel.name || 'general', `📢 **Announcement from ${me.displayName}:** ${text}`);
      await log(`📢 ${me.displayName} posted a community-wide announcement.`);
      return { message: 'Announcement posted in every channel.' };
    }
    if (input.action === 'unbanAll') {
      requireRank(5);
      const { records } = await zite.profiles.findAll({ filters: { bannedUntil: { not: null } }, limit: 2000, fields: ['id'] });
      for (const profile of records) await zite.profiles.update({ id: profile.id, record: { bannedUntil: null, banReason: null } });
      await log(`✅ ${me.displayName} unbanned ${records.length} members.`);
      return { message: `Unbanned ${records.length} members.` };
    }
    if (input.action === 'unIpBan') {
      requireRank(4);
      if (!input.targetId) fail('Choose an IP/device ban to remove.');
      const ban = await zite.ipBans.findOne({ id: input.targetId! });
      if (!ban) fail('IP/device ban not found.');
      await zite.ipBans.delete({ id: input.targetId! });
      if (ban!.profileId) await zite.profiles.update({ id: ban!.profileId, record: { bannedUntil: null, banReason: null } });
      await log(`🌐 ${me.displayName} removed an IP/device ban for ${ban!.profileId || 'a device'}.`);
      return { message: 'IP/device ban removed and the associated account unbanned.' };
    }

    if (input.action === 'clearChannel') {
      requireRank(4);
      if (!input.channelId) fail('Select a channel to clear.');
      const { records } = await zite.messages.findAll({ filters: { channelId: input.channelId }, limit: 2000, fields: ['id'] });
      for (const row of records) await zite.messages.delete({ id: row.id });
      const message = `Cleared ${records.length} messages from the channel.`;
      await log(`🛡️ ${me.displayName}: ${message}`);
      return { message };
    }
    const person = await target();
    let message = '';
    if (input.action === 'warn') {
      requireRank(1);
      await notify([person.id], `⚠️ Staff warning from ${me.displayName}: ${input.reason?.trim() || 'Please follow the community rules.'}`, '/chat');
      message = `Warning sent to ${person.displayName}.`;
    } else if (['mute', 'unmute', 'kick', 'ban', 'unban'].includes(input.action)) {
      requireRank(1);
      message = await applyMod(me, person, input.action as 'mute' | 'unmute' | 'kick' | 'ban' | 'unban', input.minutes, input.reason || '');
    } else if (input.action === 'deleteMessages') {
      requireRank(1);
      const { records } = await zite.messages.findAll({ filters: { authorId: person.id }, sort: [{ field: 'created', direction: 'desc' }], limit: 50, fields: ['id'] });
      for (const row of records) await zite.messages.delete({ id: row.id });
      message = `Deleted ${records.length} recent messages from ${person.displayName}.`;
    } else if (input.action === 'setRole') {
      requireRank(3);
      message = await setRole(me, person, input.role || 'Member', input.minutes);
    } else if (input.action === 'ipBan') {
      requireRank(4);
      if (!person.lastIp && !person.deviceId) fail('No IP/device identifier has been recorded for this member yet.');
      await zite.ipBans.create({ record: { ipAddress: person.lastIp || null, deviceId: person.deviceId || null, profileId: person.id, reason: input.reason || 'IP/device ban', bannedBy: me.displayName || me.id } });
      message = await applyMod(me, person, 'ban', undefined, input.reason || 'IP/device ban');
      message += ' Their recorded IP/device was also blocked.';
    } else if (input.action === 'giveCoins' || input.action === 'takeCoins' || input.action === 'setCoins') {
      requireRank(input.action === 'setCoins' ? 5 : 4);
      const amount = Math.floor(input.amount || 0);
      if (amount < 0 || amount > 1_000_000_000) fail('Enter a coin amount from 0 to 1,000,000,000.');
      const coins = input.action === 'setCoins' ? amount : Math.max(0, (person.coins || 0) + (input.action === 'giveCoins' ? amount : -amount));
      await zite.profiles.update({ id: person.id, record: { coins } });
      message = `${person.displayName}'s balance is now ${coins} coins.`;
    } else if (input.action === 'giveItem' || input.action === 'removeItem') {
      requireRank(5);
      const id = input.itemId || '';
      if (!id) fail('Choose a shop item.');
      const owns = new Set((person.ownedItems || '').split(',').filter(Boolean));
      const slotByKind: Record<string, string> = { role: 'shopRole', decoration: 'decoration', color: 'profileColor' };
      const item = SHOP.find((entry) => entry.id === id);
      if (!item) fail('That shop item does not exist.');
      if (input.action === 'giveItem') owns.add(id); else owns.delete(id);
      const record: Record<string, string | null> = { ownedItems: [...owns].join(',') };
      if (input.action === 'removeItem' && (person as unknown as Record<string, unknown>)[slotByKind[item!.kind]] === id) record[slotByKind[item!.kind]] = null;
      if (input.action === 'giveItem') record[slotByKind[item!.kind]] = id;
      await zite.profiles.update({ id: person.id, record });
      message = `${item!.name} ${input.action === 'giveItem' ? 'given to' : 'removed from'} ${person.displayName}.`;
    }
    await log(`🛡️ ${me.displayName}: ${message}`);
    return { message };
  });

export type ModPanelInputType = NonNullable<Parameters<typeof modPanel>[0]>['data'];
