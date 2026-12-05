import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import Casino from '../../pages/Casino';

export const Route = createFileRoute('/_app/casino')({
  component: () => <RequireAuth><Casino /></RequireAuth>,
});
