import { z } from 'zod';
import { createEndpoint } from 'zitejs/backend';
import { zite } from 'zitejs/db';
import { hashText } from '../lib/usernameAuth';

export default createEndpoint({
  description: 'Ends the current username account session',
  inputSchema: z.object({ token: z.string().optional() }),
  outputSchema: z.object({ ok: z.boolean() }),
  execute: async ({ input }) => {
    if (input.token) {
      const session = await zite.loginSessions.findOne({ filters: { tokenHash: await hashText(input.token) } });
      if (session) await zite.loginSessions.delete({ id: session.id });
    }
    return { ok: true };
  },
});
