import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { getMe } from '../lib/server';

export default createEndpoint({
  description: 'Marks the signed-in user notifications as read',
  authenticated: true,
  inputSchema: z.object({ ids: z.array(z.string()) }),
  outputSchema: z.object({ ok: z.boolean() }),
  execute: async ({ input, context }) => {
    const me = await getMe(context.user.id);
    for (const id of input.ids.slice(0, 50)) {
      const n = await zite.notifications.findOne({ id });
      if (n && n.userId === me.id) await zite.notifications.update({ id, record: { read: true } });
    }
    return { ok: true };
  },
});
