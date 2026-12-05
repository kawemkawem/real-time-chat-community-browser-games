import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';

export const aiChat = publicFn({
  method: 'POST',
  description: 'Chat with the Tralalero Tralala AI',
})
  .validator(z.object({
    action: z.enum(['ask', 'check']),
    history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string() })).optional(),
    id: z.string().optional(),
  }))
  .handler(async ({ data: input }) => {
    if (input.action === 'check' && input.id) {
      const r = await zite.aiChats.findOne({ id: input.id });
      return { id: input.id, response: r?.response || null };
    }
    const prompt = (input.history || []).slice(-10).map((m) => `${m.role === 'user' ? 'User' : 'Tralalero'}: ${m.content.slice(0, 1000)}`).join('\n');
    const rec = await zite.aiChats.create({ record: { prompt, userId: null } });
    return { id: rec.id, response: null };
  });
