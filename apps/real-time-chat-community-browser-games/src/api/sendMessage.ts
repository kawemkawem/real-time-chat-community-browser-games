import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import {
  applyMod, botPost, claimDaily, coinflip, fail, findByName, getActiveMe, isStaff, log, notify, rank, steal, type Profile,
} from '../lib/server';

const HELP = `**Commands** — Members: /balance, /daily, /coinflip <bet> <heads|tails>, /steal @user, /help. Staff: /ban @user [minutes] [reason], /mute @user [minutes] [reason], /kick @user [reason], /unban @user, /unmute @user, /lock, /unlock, /announce <text>, /clear [count]`;

async function bot(channelId: string | undefined, dmKey: string | undefined, content: string) {
  await zite.messages.create({ record: { content, channelId: channelId || null, dmKey: dmKey || null, isBot: true, authorId: 'bot' } });
}

async function runCommand(me: Profile, raw: string, channelId?: string, dmKey?: string) {
  const [cmd, ...args] = raw.trim().split(/\s+/);
  const reply = (t: string) => bot(channelId, dmKey, t);
  const needStaff = () => { if (!isStaff(me)) fail('That command is staff-only.'); };
  const target = async () => {
    const t = args[0] ? await findByName(args[0]) : undefined;
    if (!t) fail('User not found. Use @displayname.');
    return (await zite.profiles.findOne({ id: t!.id }))!;
  };
  const parseDur = () => { const n = Number(args[1]); return Number.isFinite(n) && n > 0 ? { minutes: n, reason: args.slice(2).join(' ') } : { minutes: undefined, reason: args.slice(1).join(' ') }; };

  switch (cmd.toLowerCase()) {
    case '/help': return reply(HELP);
    case '/balance': return reply(`💰 ${me.displayName} has **${me.coins || 0}** coins. Streak: ${me.streak || 0} 🔥`);
    case '/daily': return reply((await claimDaily(me)).text);
    case '/coinflip': return reply((await coinflip(me, Number(args[0]), args[1] || 'heads')).text);
    case '/steal': return reply(await steal(me, await target()));
    case '/ban': case '/mute': { needStaff(); const t = await target(); const d = parseDur(); const txt = await applyMod(me, t, cmd.slice(1) as 'ban', d.minutes, d.reason); return reply(txt); }
    case '/kick': { needStaff(); const t = await target(); return reply(await applyMod(me, t, 'kick', undefined, args.slice(1).join(' '))); }
    case '/unban': case '/unmute': { needStaff(); const t = await target(); return reply(await applyMod(me, t, cmd.slice(1) as 'unban', undefined, '')); }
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

export default createEndpoint({
  description: 'Sends a chat or direct message, running bot commands',
  authenticated: true,
  inputSchema: z.object({
    channelId: z.string().optional(),
    dmWith: z.string().optional(),
    content: z.string().max(2000),
    imageUrl: z.string().optional(),
  }),
  outputSchema: z.object({ ok: z.boolean() }),
  execute: async ({ input, context }) => {
    const me = await getActiveMe(context.user.id);
    const content = input.content.trim();
    if (!content && !input.imageUrl) fail('Message is empty.');
    if (me.mutedUntil && new Date(me.mutedUntil) > new Date()) fail(`You are muted until ${new Date(me.mutedUntil).toLocaleString()}.`);
    await zite.profiles.update({ id: me.id, record: { lastActive: new Date().toISOString(), lastSeen: new Date().toISOString() } });

    let dmKey: string | undefined;
    let channelName = '';
    if (input.dmWith) {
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
    }

    if (content.startsWith('/')) {
      await runCommand(me, content, input.channelId, dmKey);
      return { ok: true };
    }

    await zite.messages.create({
      record: { content, channelId: dmKey ? null : input.channelId!, dmKey: dmKey || null, authorId: me.id, imageUrl: input.imageUrl || null, isBot: false, pinned: false },
    });

    if (dmKey) {
      await notify([input.dmWith!], `💬 DM from ${me.displayName}: ${content.slice(0, 60) || '[image]'}`, `/chat?dm=${me.id}`);
    } else {
      const mentions = [...content.matchAll(/@(\w+)/g)].map((m) => m[1].toLowerCase());
      if (mentions.length) {
        const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id', 'displayName'] });
        const ids = records.filter((p) => mentions.includes((p.displayName || '').toLowerCase()) && p.id !== me.id).map((p) => p.id);
        if (ids.length) await notify(ids, `📣 ${me.displayName} mentioned you in #${channelName}`, `/chat?channel=${input.channelId}`);
      }
      if (channelName === 'announcements') {
        const { records } = await zite.profiles.findAll({ limit: 2000, fields: ['id'] });
        await notify(records.filter((r) => r.id !== me.id).map((r) => r.id), `📢 New announcement from ${me.displayName}`, `/chat?channel=${input.channelId}`);
      }
    }
    return { ok: true };
  },
});
