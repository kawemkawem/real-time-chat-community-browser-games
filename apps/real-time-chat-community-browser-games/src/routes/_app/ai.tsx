import { createFileRoute } from '@tanstack/react-router';

import Ai from '../../pages/Ai';

export const Route = createFileRoute('/_app/ai')({ ssr: true, component: Ai });
