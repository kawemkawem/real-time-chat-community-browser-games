import { createFileRoute } from '@tanstack/react-router';
import Shell from '../components/Shell';

export const Route = createFileRoute('/_app')({ ssr: 'data-only', component: Shell });
