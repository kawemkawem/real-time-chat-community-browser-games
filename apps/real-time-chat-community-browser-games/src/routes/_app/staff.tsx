import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import Applications from '../../pages/Applications';

export const Route = createFileRoute('/_app/staff')({
  component: () => <RequireAuth><Applications /></RequireAuth>,
});
