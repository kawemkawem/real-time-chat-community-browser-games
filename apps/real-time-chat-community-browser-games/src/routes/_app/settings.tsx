import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import Settings from '../../pages/Settings';

export const Route = createFileRoute('/_app/settings')({
  component: () => <RequireAuth><Settings /></RequireAuth>,
});
