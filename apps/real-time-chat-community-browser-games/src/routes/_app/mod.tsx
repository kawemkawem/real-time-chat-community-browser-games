import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import ModPanel from '../../pages/ModPanel';

export const Route = createFileRoute('/_app/mod')({
  ssr: 'data-only',
  component: () => <RequireAuth><ModPanel /></RequireAuth>,
});
