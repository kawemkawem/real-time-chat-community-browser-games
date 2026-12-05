import { z } from 'zod';
import { createEndpoint, ZiteError } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { createPasswordHash, createSessionToken, hashText, safeProfile } from '../lib/usernameAuth';
import { assertIdentityNotBanned, ensureChannels } from '../lib/server';

const fail = (message: string): never => { throw new ZiteError({ code: 'BAD_REQUEST', message, userFacingMessage: message }); };

export default createEndpoint({
  description: 'Creates an account with a username and password',
  inputSchema: z.object({ username: z.string(), password: z.string(), agreedTerms: z.boolean(), ipAddress: z.string().optional(), deviceId: z.string().optional() }),
  outputSchema: z.object({ token: z.string(), profile: z.any() }),
  execute: async ({ input }) => {
    await assertIdentityNotBanned(input.ipAddress, input.deviceId);
    const username = input.username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(username)) fail('Username must be 3–20 letters, numbers or underscores.');
    if (input.password.length < 8 || input.password.length > 128) fail('Password must be at least 8 characters.');
    if (input.agreedTerms !== true) fail('Please agree to the Terms of Service to create an account.');
    if (await zite.profiles.findOne({ filters: { username } })) fail('That username is already taken.');
    const { hash, salt } = await createPasswordHash(input.password);
    const existing = await zite.profiles.findAll({ limit: 1, fields: ['id'] });
    const now = new Date().toISOString();
    const profile = await zite.profiles.create({ record: {
      displayName: username,
      user: null,
      username,
      passwordHash: hash,
      passwordSalt: salt,
      failedLogins: 0,
      loginLockedUntil: null,
      role: existing.records.length ? 'Member' : 'Owner',
      coins: 100,
      streak: 0,
      agreedTerms: true,
      lastSeen: now,
      lastActive: now,
    } });
    if (!existing.records.length) await ensureChannels();
    const token = createSessionToken();
    await zite.loginSessions.create({ record: { tokenHash: await hashText(token), profileId: profile.id, expiresAt: new Date(Date.now() + 30 * 86400000).toISOString() } });
    return { token, profile: safeProfile(profile) };
  },
});
