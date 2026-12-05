import { z } from 'zod/v3';
import { publicFn } from 'zitejs/start';
import { zite } from 'zitejs/db';
import { hashText } from '../lib/usernameAuth';

export const logoutUsername = publicFn({
  method: 'POST',
  description: 'Ends the current username account session',
})
  .validator(z.object({ token: z.string().optional() }))
  .handler(async ({ data: input }) => {
    if (input.token) {
      const session = await zite.loginSessions.findOne({ filters: { tokenHash: await hashText(input.token) } });
      if (session) await zite.loginSessions.delete({ id: session.id });
    }
    return { ok: true };
  });
