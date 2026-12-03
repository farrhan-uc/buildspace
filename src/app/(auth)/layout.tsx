import './account.css';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth-shell';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="account-page">Checking access…</div>}><AuthShell>{children}</AuthShell></Suspense>;
}
