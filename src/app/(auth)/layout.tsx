import './account.css';
import { Suspense } from 'react';
import { AuthShell } from '@/components/auth-shell';
import { AccountHeader } from '@/components/account-header';
import { LocalizedText } from '@/components/localized-text';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AccountHeader />
      <Suspense fallback={<div className="account-page"><LocalizedText en="Checking access…" hi="खाते की जाँच हो रही है…" /></div>}>
        <AuthShell>{children}</AuthShell>
      </Suspense>
    </>
  );
}
