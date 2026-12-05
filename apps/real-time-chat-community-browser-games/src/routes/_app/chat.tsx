import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import RequireAuth from '../../components/RequireAuth';
import Chat from '../../pages/Chat';

export const Route = createFileRoute('/_app/chat')({
  ssr: 'data-only',
  validateSearch: z.object({ channel: z.string().optional(), dm: z.string().optional(), group: z.string().optional() }),
  component: () => <RequireAuth><Chat /></RequireAuth>,
});
