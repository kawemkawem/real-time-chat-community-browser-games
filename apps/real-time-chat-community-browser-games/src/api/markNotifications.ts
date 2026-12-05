import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { resolveMember } from '../lib/server';

export default createEndpoint({
  description: 'Marks the signed-in user notifications as read',
  inputSchema: z.object({
    sessionToken: z.string().optional(), ids: z.array(z.string()) }),
  outputSchema: z.object({ ok: z.boolean() }),
  execute: async ({ input, context }) => {
    const me = await resolveMember(context.user?.id, input.sessionToken);
    for (const id of input.ids.slice(0, 50)) {
      const n = await zite.notifications.findOne({ id });
      if (n && n.userId === me.id) await zite.notifications.update({ id, record: { read: true } });
    }
    return { ok: true };
  },
});
