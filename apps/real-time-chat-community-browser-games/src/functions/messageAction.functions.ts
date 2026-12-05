import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { fail, getActiveMember, isStaff, log } from '../lib/server';

export const messageAction = publicFn({
  method: 'POST',
  description: 'Deletes, pins or unpins a message',
})
  .validator(z.object({
    sessionToken: z.string().optional(), messageId: z.string(), action: z.enum(['delete', 'pin', 'unpin']) }))
  .handler(async ({ data: input, context }) => {
    const me = await getActiveMember(context.user?.id, input.sessionToken);
    const msg = await zite.messages.findOne({ id: input.messageId });
    if (!msg) fail('Message not found.');
    const own = msg!.authorId === me.id;
    if (input.action === 'delete') {
      if (!own && !isStaff(me)) fail('You can only delete your own messages.');
      await zite.messages.delete({ id: msg!.id });
      if (!own && msg!.channelId) {
        const author = msg!.authorId && msg!.authorId !== 'bot' ? await zite.profiles.findOne({ id: msg!.authorId }) : undefined;
        await log(`🗑️ ${me.displayName} deleted a message by ${author?.displayName || 'bot'}: "${(msg!.content || '[image]').slice(0, 120)}"`);
      }
    } else {
      if (!isStaff(me) && !msg!.dmKey) fail('Only staff can pin messages.');
      await zite.messages.update({ id: msg!.id, record: { pinned: input.action === 'pin' } });
    }
    return { ok: true };
  });

export type MessageActionInputType = NonNullable<Parameters<typeof messageAction>[0]>['data'];
