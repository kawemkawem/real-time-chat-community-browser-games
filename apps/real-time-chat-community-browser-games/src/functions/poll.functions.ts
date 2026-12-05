import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { assertIdentityNotBanned, ensureChannels, resolveMember, isStaff, today, visitPatch } from '../lib/server';
import { safeProfile } from '../lib/usernameAuth';

export const poll = publicFn({
  method: 'POST',
  description: 'Returns live chat state: channels, groups, messages, users, DMs and notifications',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    ipAddress: z.string().optional(),
    deviceId: z.string().optional(),
    channelId: z.string().optional(),
    dmWith: z.string().optional(),
    groupId: z.string().optional(),
    historyLimit: z.number().optional(),
    active: z.boolean().optional(),
  }))
  .handler(async ({ data: input, context }): Promise<any> => {
    await assertIdentityNotBanned(input.ipAddress, input.deviceId);
    const me = await resolveMember(context.user?.id, input.sessionToken, context.user?.firstName || context.user?.email?.split('@')[0]);
    const now = Date.now();
    const patch: Record<string, string | number> = { ...visitPatch(me) };
    if (input.ipAddress && me.lastIp !== input.ipAddress) patch.lastIp = input.ipAddress;
    if (input.deviceId && me.deviceId !== input.deviceId) patch.deviceId = input.deviceId;
    if (!me.lastSeen || now - new Date(me.lastSeen).getTime() > 15000) patch.lastSeen = new Date().toISOString();
    if (input.active && (!me.lastActive || now - new Date(me.lastActive).getTime() > 30000)) patch.lastActive = new Date().toISOString();
    if (Object.keys(patch).length) await zite.profiles.update({ id: me.id, record: patch });

    const staff = isStaff(me);
    const channels = (await ensureChannels())
      .filter((c) => staff || !c.staffViewOnly)
      .sort((a, b) => (a.position || 0) - (b.position || 0));

    const [{ records: profiles }, { records: notifs }, { records: dmMsgs }, { records: groupRecs }] = await Promise.all([
      zite.profiles.findAll({
        limit: 2000,
        fields: ['id', 'displayName', 'avatarUrl', 'role', 'lastSeen', 'lastActive', 'coins', 'shopRole', 'status', 'specialRole', 'decoration', 'profileColor'],
      }),
      zite.notifications.findAll({ filters: { userId: me.id, read: false }, sort: [{ field: 'created', direction: 'desc' }], limit: 30 }),
      zite.messages.findAll({ filters: { dmKey: { contains: me.id } }, sort: [{ field: 'created', direction: 'desc' }], limit: 300, fields: ['dmKey', 'content', 'imageUrl', 'authorId', 'created'] }),
      zite.groupChats.findAll({ filters: { memberIds: { contains: me.id } }, limit: 200 }),
    ]);

    // Opening a DM clears its unread notifications
    let notifications = notifs;
    if (input.dmWith) {
      const seen = notifs.filter((n) => n.link === `/chat?dm=${input.dmWith}`);
      for (const n of seen) await zite.notifications.update({ id: n.id, record: { read: true } });
      notifications = notifs.filter((n) => !seen.includes(n));
    }
    const unreadDm = new Set(notifications.map((n) => (n.link || '').match(/^\/chat\?dm=(.+)$/)?.[1]).filter(Boolean));

    const dmMap = new Map<string, { id: string; last: string; mine: boolean; created?: string; unread: boolean }>();
    for (const m of dmMsgs) {
      const other = (m.dmKey || '').split('_').find((x) => x !== me.id);
      if (!other || dmMap.has(other)) continue;
      dmMap.set(other, { id: other, last: m.content || (m.imageUrl ? '[image]' : ''), mine: m.authorId === me.id, created: m.created, unread: unreadDm.has(other) });
    }
    const dms = [...dmMap.values()];

    const groups = groupRecs
      .map((g) => ({ ...g, members: (g.memberIds || '').split(',').filter(Boolean) }))
      .filter((g) => g.members.includes(me.id));

    const limit = Math.min(Math.max(input.historyLimit || 100, 100), 1000);
    let messages: Awaited<ReturnType<typeof zite.messages.findAll>>['records'] = [];
    let hasMore = false;
    const load = async (filters: NonNullable<Parameters<typeof zite.messages.findAll>[0]>['filters']) => {
      const r = await zite.messages.findAll({ filters, sort: [{ field: 'created', direction: 'desc' }], limit });
      messages = r.records; hasMore = r.hasMore;
    };
    if (input.dmWith) await load({ dmKey: [me.id, input.dmWith].sort().join('_') });
    else if (input.groupId && groups.some((g) => g.id === input.groupId)) await load({ groupId: input.groupId });
    else if (input.channelId && channels.some((c) => c.id === input.channelId)) await load({ channelId: input.channelId });

    const fresh = { ...me, ...patch };
    const t = today();
    return {
      me: { ...safeProfile(fresh), hasPassword: Boolean(fresh.passwordHash) },
      channels,
      groups,
      messages: messages.reverse(),
      hasMore,
      profiles,
      notifications,
      dmPartners: dms.map((d) => d.id),
      dms,
      blocked: (me.blockedIds || '').split(',').filter(Boolean),
      rewards: { streak: fresh.streak || 0, claimed: fresh.lastDaily === t, spun: fresh.lastSpin === t },
      serverNow: new Date().toISOString(),
    };
  });

export type PollInputType = NonNullable<Parameters<typeof poll>[0]>['data'];
