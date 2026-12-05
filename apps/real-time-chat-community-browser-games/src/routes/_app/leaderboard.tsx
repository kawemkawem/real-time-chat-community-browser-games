import { createFileRoute } from '@tanstack/react-router';

import RequireAuth from '../../components/RequireAuth';
import Leaderboard from '../../pages/Leaderboard';

export const Route = createFileRoute('/_app/leaderboard')({
  component: () => <RequireAuth><Leaderboard /></RequireAuth>,
});
