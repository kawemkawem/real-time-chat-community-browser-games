import { createFileRoute } from '@tanstack/react-router';

import Terms from '../../pages/Terms';

export const Route = createFileRoute('/_app/terms')({ ssr: true, component: Terms });
