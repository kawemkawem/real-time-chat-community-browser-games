import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { claimDaily, getActiveMember, spinDaily } from '../lib/server';

export default createEndpoint({
  description: 'Claims the daily coin reward or the daily spin for the signed-in member',
  inputSchema: z.object({
    sessionToken: z.string().optional(), action: z.enum(['claim', 'spin']) }),
  outputSchema: z.object({ reward: z.number(), coins: z.number() }),
  execute: async ({ input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const r = input.action === 'claim' ? await claimDaily(me) : await spinDaily(me);
    return { reward: r.reward, coins: r.coins };
  },
});
