import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { applyMod, fail, getActiveMember, log, notify, rank, setRole } from '../lib/server';

export const modAction = publicFn({
  method: 'POST',
  description: 'Staff moderation: mute, kick, ban, unban, unmute, or change a role',
})
  .validator(z.object({
    sessionToken: z.string().optional(),
    targetId: z.string(),
    action: z.enum(['mute', 'unmute', 'ban', 'unban', 'kick', 'setRole', 'setSpecial']),
    reason: z.string().optional(),
    minutes: z.number().optional(),
    role: z.string().optional(),
  }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const target = await zite.profiles.findOne({ id: input.targetId });
    if (!target) fail('User not found.');
    if (input.action === 'setSpecial') {
      if (me.role !== 'Owner') fail('Only the Owner can assign community badges.');
      if (target!.id === me.id) fail('You cannot change your own community badge.');
      const allowed = ['Tester', 'Beta Tester', 'OG', 'Trusted', 'Content Creator'];
      const specialRole = input.role && allowed.includes(input.role) ? input.role : null;
      if (input.role && !specialRole) fail('Choose a valid community badge.');
      if (specialRole === 'Trusted' && rank(target!.role) > 0) fail('Trusted can only be assigned to regular members.');
      await zite.profiles.update({ id: target!.id, record: { specialRole } });
      const msg = specialRole
        ? `🏷️ **${target!.displayName}** is now **${specialRole}** — set by ${me.displayName}`
        : `🏷️ **${target!.displayName}**'s community badge was removed — set by ${me.displayName}`;
      await log(msg);
      await notify([target!.id], specialRole ? `You were given the ${specialRole} community badge.` : 'Your community badge was removed.', '/chat');
      return { message: msg };
    }
    if (me.specialRole === 'Trusted' && rank(me.role) === 0) {
      if (input.action !== 'mute') fail('Trusted members can only mute.');
      if (rank(target!.role) > 0) fail('Trusted members can only mute regular members.');
      if (!Number.isInteger(input.minutes) || (input.minutes || 0) < 1 || (input.minutes || 0) > 10) fail('Trusted members can mute for 1–10 minutes only.');
    }
    if (input.action === 'setRole') return { message: await setRole(me, target!, input.role || 'Member', input.minutes) };
    if ((input.action === 'ban' || input.action === 'unban') && rank(me.role) < 3) fail('Only Admins and above can ban or unban members.');
    return { message: await applyMod(me, target!, input.action, input.minutes, input.reason || '') };
  });

export type ModActionInputType = NonNullable<Parameters<typeof modAction>[0]>['data'];
