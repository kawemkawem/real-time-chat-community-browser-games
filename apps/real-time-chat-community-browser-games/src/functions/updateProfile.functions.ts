import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, resolveMember } from '../lib/server';

export const updateProfile = publicFn({
  method: 'POST',
  description: 'Updates the signed-in user profile, terms agreement and block list',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    displayName: z.string().optional(),
    bio: z.string().max(500).optional(),
    avatarUrl: z.string().optional(),
    bannerUrl: z.string().optional(),
    agreedTerms: z.boolean().optional(),
    block: z.string().optional(),
    unblock: z.string().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await resolveMember(context.user?.id, input.sessionToken);
    const record: Record<string, string | boolean | null> = {};
    if (input.displayName !== undefined) {
      const name = input.displayName.trim().replace(/[^A-Za-z0-9_]/g, '').slice(0, 24);
      if (name.length < 2) fail('Display name must be 2+ letters/numbers/underscores.');
      const taken = await zite.profiles.findOne({ filters: { displayName: name } });
      if (taken && taken.id !== me.id) fail('That name is taken.');
      record.displayName = name;
    }
    if (input.bio !== undefined) record.bio = input.bio;
    if (input.avatarUrl !== undefined) record.avatarUrl = input.avatarUrl || null;
    if (input.bannerUrl !== undefined) record.bannerUrl = input.bannerUrl || null;
    if (input.agreedTerms) record.agreedTerms = true;
    if (input.block || input.unblock) {
      const set = new Set((me.blockedIds || '').split(',').filter(Boolean));
      if (input.block) set.add(input.block);
      if (input.unblock) set.delete(input.unblock);
      record.blockedIds = [...set].join(',');
    }
    await zite.profiles.update({ id: me.id, record });
    return { ok: true };
  });

export type UpdateProfileInputType = NonNullable<Parameters<typeof updateProfile>[0]>['data'];
