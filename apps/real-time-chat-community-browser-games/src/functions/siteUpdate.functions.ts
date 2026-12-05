import { z } from 'zod/v3';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { getActiveMember } from '../lib/server';

export const siteUpdate = publicFn({
  method: 'POST',
  description: 'Lets the Owner notify visitors before a site-wide refresh',
})
  .validator(z.object({ action: z.enum(['status', 'force']), sessionToken: z.string().optional() }))
  .handler(async ({ data: input, context }) => {
    if (input.action === 'force') {
      const me = await getActiveMember(context.user?.id, input.sessionToken);
      if (me.role !== 'Owner') {
        throw new ZiteError({ code: 'FORBIDDEN', message: 'Only the Owner can force a site refresh.', userFacingMessage: 'Only the Owner can force a site refresh.' });
      }
      const record = await zite.siteUpdateControl.findOne({ filters: { key: 'global-refresh' } });
      if (record?.refreshAt && new Date(record.refreshAt).getTime() > Date.now()) {
        throw new ZiteError({ code: 'BAD_REQUEST', message: 'A site refresh is already in progress.', userFacingMessage: 'A site refresh is already in progress.' });
      }
      const refreshAt = new Date(Date.now() + 6000).toISOString();
      if (record) {
        await zite.siteUpdateControl.update({ id: record.id, record: { refreshAt, triggeredBy: me.displayName || 'Owner' } });
      } else {
        await zite.siteUpdateControl.create({ record: { key: 'global-refresh', refreshAt, triggeredBy: me.displayName || 'Owner' } });
      }
      return { refreshAt, message: 'Refresh notice sent to visitors.' };
    }

    const record = await zite.siteUpdateControl.findOne({ filters: { key: 'global-refresh' } });
    const refreshAt = record?.refreshAt;
    return { refreshAt: refreshAt && new Date(refreshAt).getTime() > Date.now() ? refreshAt : null };
  });

// Read-only status for route loaders; siteUpdate remains POST because its force action writes a refresh request.
export const getSiteUpdateStatus = publicFn({
  method: 'GET',
  description: 'Returns whether a site-wide refresh is in progress',
}).handler(async () => {
  const record = await zite.siteUpdateControl.findOne({ filters: { key: 'global-refresh' } });
  const refreshAt = record?.refreshAt;
  return { refreshAt: refreshAt && new Date(refreshAt).getTime() > Date.now() ? refreshAt : null };
});

export type SiteUpdateInputType = NonNullable<Parameters<typeof siteUpdate>[0]>['data'];
