import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, log, rank } from '../lib/server';
import { createPasswordHash } from '../lib/usernameAuth';

export const resetUsernamePassword = publicFn({
  method: 'POST',
  description: 'Resets a member username account to a temporary password',
})
  .validator(z.object({ targetId: z.string(), sessionToken: z.string().optional() }))
  .handler(async ({ data: input, context }) => {
    const staff = await getActiveMember(context.user?.id, input.sessionToken);
    const target = await zite.profiles.findOne({ id: input.targetId });
    if (!target) return fail('You cannot reset this member’s password.');
    if (rank(staff.role) < 3 || rank(target.role) >= rank(staff.role) || !target.username) return fail('You cannot reset this member’s password.');
    const temporaryPassword = `Temp-${Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')}`;
    const { hash, salt } = await createPasswordHash(temporaryPassword);
    await zite.profiles.update({ id: target.id, record: { passwordHash: hash, passwordSalt: salt, failedLogins: 0, loginLockedUntil: null } });
    for (;;) {
      const { records: sessions } = await zite.loginSessions.findAll({ filters: { profileId: target.id }, limit: 2000 });
      if (!sessions.length) break;
      for (const session of sessions) await zite.loginSessions.delete({ id: session.id });
    }
    await log(`🔑 ${staff.displayName} reset the username password for ${target.displayName}.`);
    return { temporaryPassword };
  });

export type ResetUsernamePasswordInputType = NonNullable<Parameters<typeof resetUsernamePassword>[0]>['data'];
