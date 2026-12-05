import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, isStaff, log, notify, rank } from '../lib/server';

export const applications = publicFn({
  method: 'POST',
  description: 'Mod applications: submit, list, accept or deny',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    action: z.enum(['submit', 'list', 'accept', 'deny']),
    answers: z.string().optional(),
    id: z.string().optional(),
  }))
  .handler(async ({ data: input, context }): Promise<any> => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    if (input.action === 'submit') {
      if (!input.answers || input.answers.length < 20) fail('Please answer the questions in more detail.');
      const existing = await zite.modApplications.findOne({ filters: { applicantId: me.id, status: 'Pending' } });
      if (existing) fail('You already have a pending application.');
      await zite.modApplications.create({ record: { answers: input.answers, applicantId: me.id, status: 'Pending' } });
      await log(`📝 ${me.displayName} submitted a mod application.`);
    }
    if (input.action === 'accept' || input.action === 'deny') {
      if (rank(me.role) < 3) fail('Only Admins and above can review applications.');
      const app = input.id ? await zite.modApplications.findOne({ id: input.id }) : undefined;
      if (!app) fail('Application not found.');
      const applicant = await zite.profiles.findOne({ id: app!.applicantId || '' });
      await zite.modApplications.update({ id: app!.id, record: { status: input.action === 'accept' ? 'Accepted' : 'Denied' } });
      if (applicant) {
        if (input.action === 'accept' && rank(applicant.role) < 2) {
          await zite.profiles.update({ id: applicant.id, record: { role: 'Mod', roleExpires: null } });
          await log(`🎖️ **${applicant.displayName}** is now **Mod** (application accepted by ${me.displayName})`);
        } else {
          await log(`❌ ${me.displayName} denied ${applicant.displayName}'s mod application.`);
        }
        await notify([applicant.id], `Your mod application was ${input.action === 'accept' ? 'accepted 🎉' : 'denied'}`, '/applications');
      }
    }
    const filters = isStaff(me) ? {} : { applicantId: me.id };
    const { records } = await zite.modApplications.findAll({ filters, sort: [{ field: 'created', direction: 'desc' }], limit: 200 });
    return { applications: records, canReview: rank(me.role) >= 3 };
  });

export type ApplicationsInputType = NonNullable<Parameters<typeof applications>[0]>['data'];
