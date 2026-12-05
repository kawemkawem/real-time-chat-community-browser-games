import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { resolveMember } from '../lib/server';

export const markNotifications = publicFn({
  method: 'POST',
  description: 'Marks the signed-in user notifications as read',
})
  .validator(z.object({
    sessionToken: z.string().optional(), ids: z.array(z.string()) }))
  .handler(async ({ data: input, context }) => {
    const me = await resolveMember(context.user?.id, input.sessionToken);
    for (const id of input.ids.slice(0, 50)) {
      const n = await zite.notifications.findOne({ id });
      if (n && n.userId === me.id) await zite.notifications.update({ id, record: { read: true } });
    }
    return { ok: true };
  });

export type MarkNotificationsInputType = NonNullable<Parameters<typeof markNotifications>[0]>['data'];
