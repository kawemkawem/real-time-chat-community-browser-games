import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, resolveMember } from '../lib/server';

export const getProfile = publicFn({
  method: 'POST',
  description: 'Gets a public profile by id',
})
  .validator(z.object({
    sessionToken: z.string().optional(), id: z.string() }))
  .handler(async ({ data: input, context }): Promise<any> => {
    await resolveMember(context.user?.id, input.sessionToken);
    const p = await zite.profiles.findOne({ id: input.id });
    if (!p) fail('User not found.');
    return {
      id: p!.id, displayName: p!.displayName, role: p!.role, shopRole: p!.shopRole, specialRole: p!.specialRole, decoration: p!.decoration, profileColor: p!.profileColor, ownedItems: p!.ownedItems, avatarUrl: p!.avatarUrl, bannerUrl: p!.bannerUrl,
      bio: p!.bio, coins: p!.coins, streak: p!.streak, roleExpires: p!.roleExpires, username: p!.username,
      mutedUntil: p!.mutedUntil, bannedUntil: p!.bannedUntil, lastSeen: p!.lastSeen,
    };
  });

export type GetProfileInputType = NonNullable<Parameters<typeof getProfile>[0]>['data'];
