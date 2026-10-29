import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { applyMod, fail, getActiveMe, setRole } from '../lib/server';

export default createEndpoint({
  description: 'Staff moderation: mute, kick, ban, unban, unmute, or change a role',
  authenticated: true,
  inputSchema: z.object({
    targetId: z.string(),
    action: z.enum(['mute', 'unmute', 'ban', 'unban', 'kick', 'setRole']),
    reason: z.string().optional(),
    minutes: z.number().optional(),
    role: z.string().optional(),
  }),
  outputSchema: z.object({ message: z.string() }),
  execute: async ({ input, context }) => {
    const me = await getActiveMe(context.user.id);
    const target = await zite.profiles.findOne({ id: input.targetId });
    if (!target) fail('User not found.');
    if (input.action === 'setRole') return { message: await setRole(me, target!, input.role || 'Member', input.minutes) };
    return { message: await applyMod(me, target!, input.action, input.minutes, input.reason || '') };
  },
});
