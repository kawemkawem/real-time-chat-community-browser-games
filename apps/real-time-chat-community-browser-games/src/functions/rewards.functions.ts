import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { claimDaily, getActiveMember, spinDaily } from '../lib/server';

export const rewards = publicFn({
  method: 'POST',
  description: 'Claims the daily coin reward or the daily spin for the signed-in member',
})
  .validator(z.object({
    sessionToken: z.string().optional(), action: z.enum(['claim', 'spin']) }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const r = input.action === 'claim' ? await claimDaily(me) : await spinDaily(me);
    return { reward: r.reward, coins: r.coins };
  });

export type RewardsInputType = NonNullable<Parameters<typeof rewards>[0]>['data'];
