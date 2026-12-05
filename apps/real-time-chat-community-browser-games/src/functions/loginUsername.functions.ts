import { z } from 'zod/v3';
import { publicFn, ZiteError } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { createSessionToken, createPasswordHash, hashText, safeEqual, safeProfile } from '../lib/usernameAuth';
import { assertIdentityNotBanned } from '../lib/server';

const fail = (message: string): never => { throw new ZiteError({ code: 'BAD_REQUEST', message, userFacingMessage: message }); };

export const loginUsername = publicFn({
  method: 'POST',
  description: 'Signs in with a username and password',
})
  .validator(z.object({ username: z.string(), password: z.string(), ipAddress: z.string().optional(), deviceId: z.string().optional() }))
  .handler(async ({ data: input }): Promise<any> => {
    await assertIdentityNotBanned(input.ipAddress, input.deviceId);
    const username = input.username.trim().toLowerCase();
    const genericError = 'Username or password is incorrect.';
    if (!/^[a-z0-9_]{3,20}$/.test(username) || input.password.length > 128) return fail(genericError);
    const profile = await zite.profiles.findOne({ filters: { username } });
    if (!profile) return fail(genericError);
    if (!profile.passwordHash || !profile.passwordSalt) return fail(genericError);
    if (profile.loginLockedUntil && new Date(profile.loginLockedUntil).getTime() > Date.now()) return fail('Too many incorrect attempts. Try again in 15 minutes.');
    const { hash } = await createPasswordHash(input.password, profile.passwordSalt);
    if (!safeEqual(hash, profile.passwordHash)) {
      const failed = (profile.failedLogins || 0) + 1;
      await zite.profiles.update({ id: profile.id, record: { failedLogins: failed >= 5 ? 0 : failed, loginLockedUntil: failed >= 5 ? new Date(Date.now() + 15 * 60000).toISOString() : null } });
      fail(genericError);
    }
    await zite.profiles.update({ id: profile.id, record: { failedLogins: 0, loginLockedUntil: null, lastSeen: new Date().toISOString() } });
    const token = createSessionToken();
    await zite.loginSessions.create({ record: { tokenHash: await hashText(token), profileId: profile.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() } });
    return { token, profile: safeProfile(profile) };
  });

export type LoginUsernameInputType = NonNullable<Parameters<typeof loginUsername>[0]>['data'];
