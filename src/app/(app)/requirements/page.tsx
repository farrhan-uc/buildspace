import type { Metadata } from 'next';
import { RequirementsFeed } from './requirements-feed';
export const metadata: Metadata = {
  title: 'Site Requirements | BuildSpace',
  robots: { index: false, follow: false },
};
export default function Page() { return <RequirementsFeed />; }
