import { createFileRoute } from '@tanstack/react-router';
import Shell from '../components/Shell';
import { getSiteUpdateStatus } from '../functions/siteUpdate.functions';

export const Route = createFileRoute('/_app')({
  loader: () => getSiteUpdateStatus(),
  component: AppLayout,
});

function AppLayout() {
  const { refreshAt } = Route.useLoaderData();
  return <Shell initialRefreshAt={refreshAt} />;
}
