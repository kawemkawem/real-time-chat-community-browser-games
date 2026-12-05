import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, isStaff, log, notify } from '../lib/server';

export const reports = publicFn({
  method: 'POST',
  description: 'Submit a report, or (staff) list and resolve reports',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    action: z.enum(['submit', 'list', 'resolve']),
    targetId: z.string().optional(),
    messageContent: z.string().optional(),
    reason: z.string().optional(),
    id: z.string().optional(),
  }))
  .handler(async ({ data: input, context }): Promise<any> => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    if (input.action === 'submit') {
      if (!input.reason?.trim()) fail('Please give a reason.');
      await zite.reports.create({ record: { reason: input.reason, reporterId: me.id, targetId: input.targetId || null, messageContent: input.messageContent || null, status: 'Open' } });
      const target = input.targetId ? await zite.profiles.findOne({ id: input.targetId }) : undefined;
      await log(`🚩 ${me.displayName} reported ${target?.displayName || 'a user'}: ${input.reason}${input.messageContent ? ` — "${input.messageContent.slice(0, 100)}"` : ''}`);
      const { records } = await zite.profiles.findAll({ filters: { role: { in: ['Owner', 'Co-Owner', 'Admin', 'Mod', 'Temp Mod'] } }, fields: ['id'], limit: 200 });
      await notify(records.map((r) => r.id), `🚩 New report from ${me.displayName}`, '/staff');
      return { reports: [] };
    }
    if (!isStaff(me)) fail('Staff only.');
    if (input.action === 'resolve' && input.id) await zite.reports.update({ id: input.id, record: { status: 'Resolved' } });
    const { records } = await zite.reports.findAll({ sort: [{ field: 'created', direction: 'desc' }], limit: 200 });
    return { reports: records };
  });

export type ReportsInputType = NonNullable<Parameters<typeof reports>[0]>['data'];
