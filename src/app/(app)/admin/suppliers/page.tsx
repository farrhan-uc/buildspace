'use client';

import { useCallback, useEffect, useState } from 'react';

type Submission = {
  id: string;
  name: string;
  category: string[];
  phone: string | null;
  whatsapp: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
  postal_code: string | null;
  website: string | null;
  description: string | null;
  created_at: string;
};

export default function SupplierAdminPage() {
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadSubmissions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/suppliers?page=${page}`, { cache: 'no-store' });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Could not load supplier submissions.');
      setSubmissions(result.suppliers ?? []);
      setTotal(result.total ?? 0);
      if (page > 1 && (page - 1) * 20 >= (result.total ?? 0)) setPage(page - 1);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Could not load supplier submissions.');
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => { void loadSubmissions(); }, [loadSubmissions]);

  const review = async (id: string, action: 'approve' | 'publish' | 'reject') => {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const response = await fetch('/api/admin/suppliers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? 'Supplier review could not be saved.');
      setNotice(action === 'approve' ? 'Supplier approved and marked verified.' : action === 'publish' ? 'Supplier published without a verification badge.' : 'Supplier rejected and kept out of search.');
      await loadSubmissions();
    } catch (reviewError) {
      setError(reviewError instanceof Error ? reviewError.message : 'Supplier review could not be saved.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <div className="text-xs uppercase tracking-[0.3em] text-brass">Admin</div>
      <h1 className="mt-3 text-4xl font-semibold text-paper">Supplier submissions</h1>
      <p className="mt-2 text-sm text-slate-300">Review submitted business details before they are visible in supplier search.</p>

      {error ? <div role="alert" className="mt-5 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">{error}</div> : null}
      {notice ? <div role="status" className="mt-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">{notice}</div> : null}
      {loading ? <div role="status" className="mt-6 rounded-[28px] border border-white/10 bg-white/5 p-8 text-slate-300">Loading submissions…</div> : null}
      {!loading && !error && submissions.length === 0 ? <div className="mt-6 rounded-[28px] border border-dashed border-white/10 bg-white/5 p-8 text-center text-slate-300">No supplier submissions are waiting for review.</div> : null}

      <div className="mt-6 space-y-4">
        {!loading ? submissions.map((submission) => (
          <article key={submission.id} className="rounded-[28px] border border-white/10 bg-white/5 p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-xl font-semibold text-paper">{submission.name}</h2>
                <p className="mt-1 text-sm text-brass">{submission.category.join(', ')}</p>
                <p className="mt-3 text-sm text-slate-200">{[submission.address, submission.city, submission.district, submission.postal_code].filter(Boolean).join(', ') || 'No address provided'}</p>
                {submission.phone ? <p className="mt-2 text-sm text-slate-300">Phone: {submission.phone}</p> : null}
                {submission.whatsapp ? <p className="mt-1 text-sm text-slate-300">WhatsApp: {submission.whatsapp}</p> : null}
                {submission.website ? <p className="mt-1 break-all text-sm text-slate-300">Website: {submission.website}</p> : null}
                {submission.description ? <p className="mt-3 text-sm text-slate-300">{submission.description}</p> : null}
                <p className="mt-3 text-xs text-slate-400">Submitted {new Date(submission.created_at).toLocaleDateString()}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button type="button" disabled={busyId === submission.id} onClick={() => void review(submission.id, 'approve')} className="rounded-full bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-200 disabled:opacity-50">Approve & verify</button>
                <button type="button" disabled={busyId === submission.id} onClick={() => void review(submission.id, 'publish')} className="rounded-full border border-white/10 px-4 py-2 text-sm font-medium text-slate-200 disabled:opacity-50">Publish unverified</button>
                <button type="button" disabled={busyId === submission.id} onClick={() => void review(submission.id, 'reject')} className="rounded-full border border-red-500/30 px-4 py-2 text-sm font-medium text-red-200 disabled:opacity-50">Reject</button>
              </div>
              {!loading && total > 20 ? (
                <div className="mt-6 flex items-center justify-center gap-4">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 disabled:opacity-40">Previous</button>
                  <span className="text-sm text-slate-400">Page {page} of {Math.ceil(total / 20)}</span>
                  <button type="button" disabled={page >= Math.ceil(total / 20)} onClick={() => setPage((current) => current + 1)} className="rounded-full border border-white/10 px-4 py-2 text-sm text-slate-200 disabled:opacity-40">Next</button>
                </div>
              ) : null}
            </div>
          </article>
        )) : null}
      </div>
    </div>
  );
}
