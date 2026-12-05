import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { applyMod, fail, getActiveMember, log, notify, rank, setRole } from '../lib/server';

export default createEndpoint({
  description: 'Staff moderation: mute, kick, ban, unban, unmute, or change a role',
  inputSchema: z.object({
    sessionToken: z.string().optional(),
    targetId: z.string(),
    action: z.enum(['mute', 'unmute', 'ban', 'unban', 'kick', 'setRole', 'setSpecial']),
    reason: z.string().optional(),
    minutes: z.number().optional(),
    role: z.string().optional(),
  }),
  outputSchema: z.object({ message: z.string() }),
  execute: async ({ input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const target = await zite.profiles.findOne({ id: input.targetId });
    if (!target) fail('User not found.');
    if (input.action === 'setSpecial') {
      if (me.role !== 'Owner') fail('Only the Owner can give Content Creator.');
      const on = !target!.specialRole;
      await zite.profiles.update({ id: target!.id, record: { specialRole: on ? 'Content Creator' : null } });
      const msg = `🎬 **${target!.displayName}** ${on ? 'is now a Content Creator' : 'is no longer a Content Creator'} — set by ${me.displayName}`;
      await log(msg);
      await notify([target!.id], on ? 'You were given the 🎬 Content Creator role!' : 'Your Content Creator role was removed', '/chat');
      return { message: msg };
    }
    if (input.action === 'setRole') return { message: await setRole(me, target!, input.role || 'Member', input.minutes) };
    if ((input.action === 'ban' || input.action === 'unban') && rank(me.role) < 3) fail('Only Admins and above can ban or unban members.');
    return { message: await applyMod(me, target!, input.action, input.minutes, input.reason || '') };
  },
});
