import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, resolveMember, isStaff } from '../lib/server';

const WINDOW_MS = 25000;
const TICK_MS = 100;

export const liveMessages = publicFn({
  method: 'POST',
  description: 'Streams new messages in the open channel, DM or group as they arrive',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    channelId: z.string().optional(),
    dmWith: z.string().optional(),
    groupId: z.string().optional(),
    after: z.string().optional(),
    knownIds: z.array(z.string()).optional(),
  }))
  .handler(async function* ({ data: input, context }) {
    const me = await resolveMember(context.user?.id, input.sessionToken);
    let filters: NonNullable<Parameters<typeof zite.messages.findAll>[0]>['filters'];
    if (input.dmWith) filters = { dmKey: [me.id, input.dmWith].sort().join('_') };
    else if (input.groupId) {
      const g = await zite.groupChats.findOne({ id: input.groupId });
      if (!g || !(g.memberIds || '').split(',').includes(me.id)) fail('Group not found.');
      filters = { groupId: input.groupId };
    } else if (input.channelId) {
      const ch = await zite.channels.findOne({ id: input.channelId });
      if (!ch || (ch.staffViewOnly && !isStaff(me))) fail('No access.');
      filters = { channelId: input.channelId };
    } else fail('Nothing to watch.');

    let after = input.after ? new Date(input.after).getTime() : 0;
    const seen = new Set(input.knownIds || []);
    const start = Date.now();
    yield '\n'; // open the connection right away
    while (Date.now() - start < WINDOW_MS) {
      const { records } = await zite.messages.findAll({ filters, sort: [{ field: 'created', direction: 'desc' }], limit: 30 });
      const fresh = records
        .filter((m) => !seen.has(m.id) && (!after || new Date(m.created || 0).getTime() >= after))
        .reverse();
      if (fresh.length) {
        for (const m of fresh) { seen.add(m.id); after = Math.max(after, new Date(m.created || 0).getTime()); }
        yield JSON.stringify(fresh) + '\n';
      }
      await new Promise((r) => setTimeout(r, TICK_MS));
    }
    return { ended: true };
  });

export type LiveMessagesInputType = NonNullable<Parameters<typeof liveMessages>[0]>['data'];
