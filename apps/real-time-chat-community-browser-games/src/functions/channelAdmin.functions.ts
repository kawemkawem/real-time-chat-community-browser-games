import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, isStaff, log, rank } from '../lib/server';

export const channelAdmin = publicFn({
  method: 'POST',
  description: 'Staff channel management: create, rename, delete, lock and unlock channels',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    action: z.enum(['create', 'rename', 'delete', 'lock', 'unlock']),
    id: z.string().optional(),
    name: z.string().optional(),
    staffPostOnly: z.boolean().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    if (!isStaff(me)) fail('Staff only.');
    const name = (input.name || '').toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-').slice(0, 30);
    if (input.action === 'create') {
      if (!name) fail('Name required.');
      const { records } = await zite.channels.findAll({ limit: 100, fields: ['position'] });
      await zite.channels.create({ record: { name, staffPostOnly: !!input.staffPostOnly, staffViewOnly: false, locked: false, position: Math.max(0, ...records.map((r) => r.position || 0)) + 1 } });
      await log(`➕ ${me.displayName} created #${name}`);
      return { ok: true };
    }
    const ch = input.id ? await zite.channels.findOne({ id: input.id }) : undefined;
    if (!ch) fail('Channel not found.');
    if (input.action === 'rename') {
      if (!name) fail('Name required.');
      await zite.channels.update({ id: ch!.id, record: { name } });
      await log(`✏️ ${me.displayName} renamed #${ch!.name} → #${name}`);
    } else if (input.action === 'delete') {
      if (['moderation-logs', 'announcements'].includes(ch!.name || '')) fail('This channel is required.');
      await zite.channels.delete({ id: ch!.id });
      await log(`🗑️ ${me.displayName} deleted #${ch!.name}`);
    } else {
      if (rank(me.role) < 3) fail('Only Admins and above can lock chat.');
      const locked = input.action === 'lock';
      await zite.channels.update({ id: ch!.id, record: { locked } });
      await zite.messages.create({ record: { content: `${locked ? '🔒 Chat locked' : '🔓 Chat unlocked'} by ${me.displayName}.`, channelId: ch!.id, isBot: true, authorId: 'bot' } });
      await log(`${locked ? '🔒' : '🔓'} #${ch!.name} ${locked ? 'locked' : 'unlocked'} by ${me.displayName}`);
    }
    return { ok: true };
  });

export type ChannelAdminInputType = NonNullable<Parameters<typeof channelAdmin>[0]>['data'];
