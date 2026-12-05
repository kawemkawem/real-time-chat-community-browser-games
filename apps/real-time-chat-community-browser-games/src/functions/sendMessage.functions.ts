import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import {
  applyMod, botPost, claimDaily, coinflip, fail, findByName, getActiveMember, isStaff, log, notify, rank, steal, type Profile,
} from '../lib/server';
import * as G from '../lib/casinoGames';
import { postTrivia, checkTrivia } from '../lib/trivia';

const HELP = `**Commands** — Coins: /balance, /daily, /status <message>, /give @user <amount>, /shop, /buy <item>, /steal @user. **#casino only:** /coinflip <bet> <heads|tails>, /blackjack <bet> then /hit or /stand, /tower <bet> then /climb <1-3> or /cashout, /dice <bet> <1-6>, /roulette <bet> <red|black|green>. Shop: /equip <id>, /unequip <role|decoration|color>. Staff: /trivia, /ban @user [minutes] [reason], /mute @user [minutes] [reason], /kick @user [reason], /unban @user, /unmute @user, /lock, /unlock, /announce <text>, /clear [count]`;

async function bot(channelId: string | undefined, dmKey: string | undefined, content: string) {
  await zite.messages.create({ record: { content, channelId: channelId || null, dmKey: dmKey || null, isBot: true, authorId: 'bot' } });
}

const FALLBACK = ['Tralalero tralala! 🦈👟', 'Sì sì, I hear you amico! 🌊', 'Running on my Nikes, be right back 👟💨', 'Brainrot level: maximum 🧠'];

async function filterContent(text: string) {
  const { records } = await zite.filteredWords.findAll({ limit: 2000, fields: ['phrase'] });
  const phrases = records.map((row) => row.phrase?.trim()).filter((phrase): phrase is string => Boolean(phrase)).sort((a, b) => b.length - a.length);
  return phrases.reduce((result, phrase) => {
    const escaped = [...phrase].map((char) => '.^$*+?()[]{}|\\'.includes(char) ? String.fromCharCode(92) + char : char).join('');
    const left = /^[a-z0-9_]/i.test(phrase) ? '(^|[^a-z0-9_])' : '()';
    const right = /[a-z0-9_]$/i.test(phrase) ? '(?=$|[^a-z0-9_])' : '';
    const regex = new RegExp(`${left}(${escaped})${right}`, 'gi');
    return result.replace(regex, (_match, prefix: string, matched: string) => `${prefix}${[...matched].map((char) => char.trim() ? '*' : char).join('')}`);
  }, text);
}
async function botReply(name: string, content: string, where: { channelId?: string; groupId?: string }, replyToId: string, channelName: string) {
  const post = (text: string) => zite.messages.create({ record: { content: `@${name} ${text}`, channelId: where.channelId || null, groupId: where.groupId || null, isBot: true, authorId: 'bot', replyToId } });
  const rec = await zite.aiChats.create({ record: { prompt: `You are TBot, the friendly robot chat bot in #${channelName}. ${name} pinged you. Reply briefly. User: ${content.slice(0, 800)}`, userId: null } });
  for (let i = 0; i < 12; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const r = await zite.aiChats.findOne({ id: rec.id });
    if (r?.response) { await post(r.response); return; }
  }
  await post(FALLBACK[Math.floor(Math.random() * FALLBACK.length)]);
}

async function runCommand(me: Profile, raw: string, channelId?: string, dmKey?: string, channelName = '') {
  const [cmd, ...args] = raw.trim().split(/\s+/);
  const reply = (t: string) => bot(channelId, dmKey, t);
  const needStaff = () => { if (!isStaff(me)) fail('That command is staff-only.'); };
  const target = async () => {
    const t = args[0] ? await findByName(args[0]) : undefined;
    if (!t) fail('User not found. Use @displayname.');
    return (await zite.profiles.findOne({ id: t!.id }))!;
  };
  const parseDur = () => { const n = Number(args[1]); return Number.isFinite(n) && n > 0 ? { minutes: n, reason: args.slice(2).join(' ') } : { minutes: undefined, reason: args.slice(1).join(' ') }; };

  const casinoOnly = () => { if (channelName !== 'casino') fail('Casino games only work in #casino 🎰'); };

  switch (cmd.toLowerCase()) {
    case '/help': return reply(HELP);
    case '/balance': return reply(`💰 ${me.displayName} has **${me.coins || 0}** coins. Streak: ${me.streak || 0} 🔥`);
    case '/daily': return reply((await claimDaily(me)).text);
    case '/coinflip': casinoOnly(); return reply((await coinflip(me, Number(args[0]), args[1] || 'heads')).text);
    case '/blackjack': case '/bj': casinoOnly(); return reply(await G.blackjackStart(me, Number(args[0])));
    case '/hit': casinoOnly(); return reply(await G.blackjackHit(me));
    case '/stand': casinoOnly(); return reply(await G.blackjackStand(me));
    case '/tower': casinoOnly(); return reply(await G.towerStart(me, Number(args[0])));
    case '/climb': casinoOnly(); return reply(await G.towerClimb(me, Number(args[0])));
    case '/cashout': casinoOnly(); return reply(await G.towerCashout(me));
    case '/dice': casinoOnly(); return reply(await G.dice(me, Number(args[0]), Number(args[1])));
    case '/roulette': casinoOnly(); return reply(await G.roulette(me, Number(args[0]), args[1] || ''));
    case '/give': return reply(await G.give(me, await target(), Number(args[1])));
    case '/status': {
      const status = args.join(' ').slice(0, 80);
      await zite.profiles.update({ id: me.id, record: { status: status || null } });
      return reply(status ? `✨ ${me.displayName} set their status: "${status}"` : `✨ ${me.displayName} cleared their status.`);
    }
    case '/equip': return reply(await G.equip(me, args[0] || ''));
    case '/unequip': return reply(await G.unequip(me, args[0] || ''));
    case '/trivia': needStaff(); await postTrivia(); return;
    case '/shop': return reply(G.shopText());
    case '/buy': return reply(await G.buy(me, args[0] || ''));
    case '/steal': return reply(await steal(me, await target()));
    case '/ban': { if (rank(me.role) < 3) fail('Only Admins and above can ban members.'); const t = await target(); const d = parseDur(); return reply(await applyMod(me, t, 'ban', d.minutes, d.reason)); }
    case '/mute': { if (!isStaff(me) && me.specialRole !== 'Trusted') fail('That command is staff-only.'); const t = await target(); const d = parseDur(); return reply(await applyMod(me, t, 'mute', d.minutes, d.reason)); }
    case '/kick': { needStaff(); const t = await target(); return reply(await applyMod(me, t, 'kick', undefined, args.slice(1).join(' '))); }
    case '/unban': { if (rank(me.role) < 3) fail('Only Admins and above can unban members.'); const t = await target(); return reply(await applyMod(me, t, 'unban', undefined, '')); }
    case '/unmute': { needStaff(); const t = await target(); return reply(await applyMod(me, t, 'unmute', undefined, '')); }
    case '/lock': case '/unlock': {
      if (rank(me.role) < 3) fail('Only Admins and above can lock chat.');
      if (!channelId) fail('Use this in a channel.');
      const locked = cmd === '/lock';
      const ch = await zite.channels.findOne({ id: channelId! });
      await zite.channels.update({ id: channelId!, record: { locked } });
      await log(`${locked ? '🔒' : '🔓'} #${ch?.name} ${locked ? 'locked' : 'unlocked'} by ${me.displayName}`);
      return reply(`${locked ? '🔒 Chat locked' : '🔓 Chat unlocked'} by ${me.displayName}.`);
    }
    case '/announce': {
      needStaff();
      const text = args.join(' ');
      if (!text) fail('Usage: /announce <text>');
      await botPost('announcements', `📢 **Announcement from ${me.displayName}:** ${text}`);
      const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id'] });
      await notify(records.filter((r) => r.id !== me.id).map((r) => r.id), `📢 ${text.slice(0, 80)}`, '/chat');
      return channelId ? reply('📢 Announcement posted.') : undefined;
    }
    case '/clear': {
      needStaff();
      if (!channelId) fail('Use this in a channel.');
      const n = Math.min(Math.max(Number(args[0]) || 20, 1), 100);
      const { records } = await zite.messages.findAll({ filters: { channelId: channelId! }, sort: [{ field: 'created', direction: 'desc' }], limit: n, fields: ['id'] });
      for (const r of records) await zite.messages.delete({ id: r.id });
      const ch = await zite.channels.findOne({ id: channelId! });
      await log(`🧹 ${me.displayName} cleared ${records.length} messages in #${ch?.name}`);
      return reply(`🧹 Cleared ${records.length} messages.`);
    }
    default: return reply(`Unknown command ${cmd}. Type /help.`);
  }
}

export const sendMessage = publicFn({
  method: 'POST',
  description: 'Sends a chat or direct message, running bot commands',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    channelId: z.string().optional(),
    dmWith: z.string().optional(),
    groupId: z.string().optional(),
    content: z.string().max(2000),
    imageUrl: z.string().optional(),
    replyToId: z.string().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const content = await filterContent(input.content.trim());
    if (!content && !input.imageUrl) fail('Message is empty.');
    if (me.mutedUntil && new Date(me.mutedUntil) > new Date()) fail(`You are muted until ${new Date(me.mutedUntil).toLocaleString()}.`);
    await zite.profiles.update({ id: me.id, record: { lastActive: new Date().toISOString(), lastSeen: new Date().toISOString() } });

    let dmKey: string | undefined;
    let channelName = '';
    let groupId: string | undefined;
    let groupMembers: string[] = [];
    if (input.groupId) {
      const g = await zite.groupChats.findOne({ id: input.groupId });
      groupMembers = (g?.memberIds || '').split(',').filter(Boolean);
      if (!g || !groupMembers.includes(me.id)) fail('Group not found.');
      groupId = g!.id;
      channelName = g!.name || 'group';
      if (content.startsWith('/')) fail('Commands only work in channels.');
    } else if (input.dmWith) {
      const other = await zite.profiles.findOne({ id: input.dmWith });
      if (!other) fail('User not found.');
      const blocked = (me.blockedIds || '').split(',').includes(other!.id) || (other!.blockedIds || '').split(',').includes(me.id);
      if (blocked) fail('You cannot message this user.');
      dmKey = [me.id, other!.id].sort().join('_');
    } else {
      const ch = input.channelId ? await zite.channels.findOne({ id: input.channelId }) : undefined;
      if (!ch) fail('Channel not found.');
      channelName = ch!.name || '';
      const r = rank(me.role);
      if (ch!.staffViewOnly && r < 1) fail('No access.');
      if (ch!.locked && r < 4 && !content.startsWith('/unlock')) fail('🔒 This chat is locked.');
      if (ch!.staffPostOnly && r < 1) fail('Only staff can post here.');
      if (channelName === 'rules' && me.role !== 'Owner') fail('Only the Owner can post in #rules.');
    }

    if (content.startsWith('/')) {
      await runCommand(me, content, input.channelId, dmKey, channelName);
      return { ok: true };
    }

    const created = await zite.messages.create({
      record: { content, channelId: dmKey || groupId ? null : input.channelId!, dmKey: dmKey || null, groupId: groupId || null, authorId: me.id, imageUrl: input.imageUrl || null, isBot: false, pinned: false, replyToId: input.replyToId || null },
    });

    if (groupId) {
      const others = groupMembers.filter((x) => x !== me.id);
      const mentions = [...content.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase());
      if (mentions.length && others.length) {
        const { records: all } = await zite.profiles.findAll({ limit: 2000, fields: ['id', 'displayName'] });
        const records = all.filter((p) => others.includes(p.id));
        const ids = records.filter((p) => mentions.includes((p.displayName || '').toLowerCase())).map((p) => p.id);
        if (ids.length) await notify(ids, `📣 Mention · ${me.displayName} in ${channelName}: "${content.slice(0, 120)}"`, `/chat?group=${groupId}`);
      }
      if (mentions.includes('tbot')) await botReply(me.displayName || 'someone', content, { groupId }, created.id, channelName);
    } else if (dmKey) {
      await notify([input.dmWith!], `💬 DM from ${me.displayName}: ${content.slice(0, 60) || '[image]'}`, `/chat?dm=${me.id}`);
    } else {
      const mentions = [...content.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase());
      if (mentions.length) {
        const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id', 'displayName'] });
        const ids = records.filter((p) => mentions.includes((p.displayName || '').toLowerCase()) && p.id !== me.id).map((p) => p.id);
        if (ids.length) await notify(ids, `📣 Mention · ${me.displayName} in #${channelName}: "${content.slice(0, 120)}"`, `/chat?channel=${input.channelId}`);
      }
      if (input.replyToId) {
        const orig = await zite.messages.findOne({ id: input.replyToId });
        if (orig?.authorId && orig.authorId !== 'bot' && orig.authorId !== me.id) {
          await notify([orig.authorId], `↩️ Reply · ${me.displayName} in #${channelName}: "${content.slice(0, 120)}"`, `/chat?channel=${input.channelId}`);
        }
      }
      if (channelName === 'general') await checkTrivia(me, content, input.channelId!);
      {
      }
      if (channelName === 'announcements') {
        const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id'] });
        await notify(records.filter((r) => r.id !== me.id).map((r) => r.id), `📢 New announcement from ${me.displayName}`, `/chat?channel=${input.channelId}`);
      }
      if (mentions.includes('tbot')) {
        await botReply(me.displayName || 'someone', content, { channelId: input.channelId! }, created.id, channelName);
      }
    }
    return { ok: true };
  });

export type SendMessageInputType = NonNullable<Parameters<typeof sendMessage>[0]>['data'];
