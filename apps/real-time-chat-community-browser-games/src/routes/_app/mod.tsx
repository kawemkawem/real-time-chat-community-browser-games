import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import ModPanel from '../../pages/ModPanel';

export const Route = createFileRoute('/_app/mod')({
  component: () => <RequireAuth><ModPanel /></RequireAuth>,
});
