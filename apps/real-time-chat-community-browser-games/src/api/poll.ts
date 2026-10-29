import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { ensureChannels, getMe, isStaff } from '../lib/server';

export default createEndpoint({
  description: 'Returns live chat state: channels, messages, users, DMs and notifications',
  authenticated: true,
  inputSchema: z.object({
    channelId: z.string().optional(),
    dmWith: z.string().optional(),
    active: z.boolean().optional(),
  }),
  outputSchema: z.any(),
  execute: async ({ input, context }) => {
    const me = await getMe(context.user.id, context.user.firstName || context.user.email.split('@')[0]);
    const now = Date.now();
    const patch: Record<string, string> = {};
    if (!me.lastSeen || now - new Date(me.lastSeen).getTime() > 15000) patch.lastSeen = new Date().toISOString();
    if (input.active && (!me.lastActive || now - new Date(me.lastActive).getTime() > 30000)) patch.lastActive = new Date().toISOString();
    if (Object.keys(patch).length) await zite.profiles.update({ id: me.id, record: patch });

    const staff = isStaff(me);
    const channels = (await ensureChannels())
      .filter((c) => staff || !c.staffViewOnly)
      .sort((a, b) => (a.position || 0) - (b.position || 0));

    const [{ records: profiles }, { records: notifs }, { records: dmMsgs }] = await Promise.all([
      zite.profiles.findAll({
        limit: 2000,
        fields: ['id', 'displayName', 'avatarUrl', 'role', 'lastSeen', 'lastActive', 'coins', 'shopRole', 'status', 'specialRole', 'decoration', 'profileColor'],
      }),
      zite.notifications.findAll({ filters: { userId: me.id, read: false }, sort: [{ field: 'created', direction: 'desc' }], limit: 30 }),
      zite.messages.findAll({ filters: { dmKey: { contains: me.id } }, sort: [{ field: 'created', direction: 'desc' }], limit: 300, fields: ['dmKey'] }),
    ]);

    const dmPartners = [...new Set(dmMsgs.map((m) => (m.dmKey || '').split('_').find((x) => x !== me.id) || ''))].filter(Boolean);

    let messages: Awaited<ReturnType<typeof zite.messages.findAll>>['records'] = [];
    if (input.dmWith) {
      const key = [me.id, input.dmWith].sort().join('_');
      messages = (await zite.messages.findAll({ filters: { dmKey: key }, sort: [{ field: 'created', direction: 'desc' }], limit: 100 })).records;
    } else if (input.channelId && channels.some((c) => c.id === input.channelId)) {
      messages = (await zite.messages.findAll({ filters: { channelId: input.channelId }, sort: [{ field: 'created', direction: 'desc' }], limit: 100 })).records;
    }

    return {
      me: { ...me, ...patch },
      channels,
      messages: messages.reverse(),
      profiles,
      notifications: notifs,
      dmPartners,
      blocked: (me.blockedIds || '').split(',').filter(Boolean),
      serverNow: new Date().toISOString(),
    };
  },
});
