import { useCallback, useEffect, useState } from 'react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { FaqRequest } from '../../types';
import { CopyButton } from '../ui/CopyButton';
import { FormAlert } from '../ui/FormAlert';
import { SkeletonTable } from '../ui/Skeleton';
import { StatusBadge } from '../ui/StatusBadge';

export function FaqRequestsPanel() {
  const [requests, setRequests] = useState<FaqRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [answersById, setAnswersById] = useState<Record<number, string>>({});
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const loadFaqs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ requests: FaqRequest[]; updated_at: string }>('/faq-requests');
      setRequests(res.requests);
      setUpdatedAt(res.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFaqs();
  }, [loadFaqs]);

  const handleUpdate = async (faq: FaqRequest, status: 'OPEN' | 'ANSWERED' | 'PUBLISHED') => {
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>(`/faq-requests/${faq.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          admin_answer: answersById[faq.id] ?? faq.admin_answer ?? '',
        }),
      });
      setAlert({ type: 'success', title: 'FAQ request updated', message: res.message });
      await loadFaqs();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Update failed',
        message: err instanceof ApiError ? err.message : 'Unable to save FAQ answer.',
      });
    }
  };

  if (loading) return <SkeletonTable rows={4} />;

  return (
    <div className="space-y-5">
      {alert && (
        <FormAlert
          type={alert.type}
          title={alert.title}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      <div className="flex items-center justify-between">
        <p className="text-xs text-zinc-500">{requests.length} total FAQ request(s)</p>
        {updatedAt && (
          <span className="text-[11px] text-zinc-500">
            Last updated {formatDateTime(updatedAt)}
          </span>
        )}
      </div>

      <div className="space-y-4">
        {requests.map((faq) => (
          <div
            key={faq.id}
            className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold">{faq.request_code}</span>
                <CopyButton value={faq.request_code} compact />
                <StatusBadge value={faq.status} />
                <span className="rounded bg-canvas-light px-2 py-0.5 text-[11px] font-medium text-zinc-600 dark:bg-canvas-dark dark:text-zinc-300">
                  {faq.category}
                </span>
              </div>
              <span className="font-mono text-[11px] text-zinc-500">
                {formatDateTime(faq.created_at)}
              </span>
            </div>

            <p className="mt-2 text-sm font-semibold text-zinc-900 dark:text-white">
              {faq.question}
            </p>
            <p className="mt-1 text-xs text-zinc-500">
              Submitted by {faq.requester_name} ({faq.requester_email}
              {faq.portal_role ? ` · ${faq.portal_role}` : ''})
            </p>

            <div className="no-print mt-3 space-y-2">
              <textarea
                rows={2}
                placeholder="Write admin answer..."
                value={answersById[faq.id] ?? faq.admin_answer ?? ''}
                onChange={(e) =>
                  setAnswersById((prev) => ({ ...prev, [faq.id]: e.target.value }))
                }
                className="w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleUpdate(faq, 'ANSWERED')}
                  className="rounded-lg bg-sky-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-800"
                >
                  Save Answer
                </button>
                <button
                  type="button"
                  onClick={() => handleUpdate(faq, 'PUBLISHED')}
                  className="rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
                >
                  Publish to Help FAQ
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
