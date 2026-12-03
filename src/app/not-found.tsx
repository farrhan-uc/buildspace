import Link from 'next/link';
import { AccountHeader } from '@/components/account-header';
import { LocalizedText } from '@/components/localized-text';

export default function NotFound() {
  return (
    <>
      <AccountHeader />
      <main className="mx-auto max-w-3xl px-6 py-24 text-center">
        <h1 className="text-4xl font-semibold"><LocalizedText en="Page not found" hi="पेज नहीं मिला" /></h1>
        <Link href="/" className="mt-6 inline-flex min-h-11 items-center rounded-full bg-brass px-5 font-semibold text-slate-950">
          <LocalizedText en="Back to BuildSpace" hi="BuildSpace पर लौटें" />
        </Link>
      </main>
    </>
  );
}
