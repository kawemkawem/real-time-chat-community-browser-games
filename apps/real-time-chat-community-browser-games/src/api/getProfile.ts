import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { fail, resolveMember } from '../lib/server';

export default createEndpoint({
  description: 'Gets a public profile by id',
  inputSchema: z.object({
    sessionToken: z.string().optional(), id: z.string() }),
  outputSchema: z.any(),
  execute: async ({ input, context }) => {
    await resolveMember(context.user?.id, input.sessionToken);
    const p = await zite.profiles.findOne({ id: input.id });
    if (!p) fail('User not found.');
    return {
      id: p!.id, displayName: p!.displayName, role: p!.role, shopRole: p!.shopRole, specialRole: p!.specialRole, decoration: p!.decoration, profileColor: p!.profileColor, ownedItems: p!.ownedItems, avatarUrl: p!.avatarUrl, bannerUrl: p!.bannerUrl,
      bio: p!.bio, coins: p!.coins, streak: p!.streak, roleExpires: p!.roleExpires, username: p!.username,
      mutedUntil: p!.mutedUntil, bannedUntil: p!.bannedUntil, lastSeen: p!.lastSeen,
    };
  },
});
