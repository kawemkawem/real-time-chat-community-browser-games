import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, resolveMember } from '../lib/server';
import { createPasswordHash, hashText, safeEqual } from '../lib/usernameAuth';

export const updateCredentials = publicFn({
  method: 'POST',
  description: 'Adds or updates a username and password for the signed-in member',
})
  .validator(z.object({ username: z.string(), password: z.string(), currentPassword: z.string().optional(), sessionToken: z.string().optional() }))
  .handler(async ({ data: input, context }) => {
    const me = await resolveMember(context.user?.id, input.sessionToken);
    const username = input.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(username)) fail('Username must be 3–20 letters, numbers or underscores.');
    if (input.password.length < 8 || input.password.length > 128) fail('Password must be at least 8 characters.');
    const taken = await zite.profiles.findOne({ filters: { username } });
    if (taken && taken.id !== me.id) fail('That username is already taken.');
    if (me.passwordHash) {
      if (me.loginLockedUntil && new Date(me.loginLockedUntil).getTime() > Date.now()) fail('Too many incorrect attempts. Try again in 15 minutes.');
      if (!input.currentPassword || !me.passwordSalt) fail('Enter your current password first.');
      const check = await createPasswordHash(input.currentPassword!, me.passwordSalt!);
      if (!safeEqual(check.hash, me.passwordHash)) {
        const failed = (me.failedLogins || 0) + 1;
        await zite.profiles.update({ id: me.id, record: { failedLogins: failed >= 5 ? 0 : failed, loginLockedUntil: failed >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null } });
        fail('Current password is incorrect.');
      }
    }
    const { hash, salt } = await createPasswordHash(input.password);
    await zite.profiles.update({ id: me.id, record: { username, passwordHash: hash, passwordSalt: salt, failedLogins: 0, loginLockedUntil: null } });
    const activeHash = input.sessionToken ? await hashText(input.sessionToken) : undefined;
    for (;;) {
      const { records: sessions } = await zite.loginSessions.findAll({ filters: { profileId: me.id }, limit: 2000 });
      const stale = sessions.filter((session) => !activeHash || session.tokenHash !== activeHash);
      if (!stale.length) break;
      for (const session of stale) await zite.loginSessions.delete({ id: session.id });
    }
    return { ok: true, username };
  });

export type UpdateCredentialsInputType = NonNullable<Parameters<typeof updateCredentials>[0]>['data'];
