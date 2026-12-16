import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { ServiceRequest } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyButton } from '../../components/ui/CopyButton';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudentServicesPage() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const [category, setCategory] = useState<'CLEANING' | 'ROOM_SERVICE'>('CLEANING');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [preferredSlot, setPreferredSlot] = useState('17:00 - 18:00');
  const [priority, setPriority] = useState<'NORMAL' | 'URGENT'>('NORMAL');
  const [submitting, setSubmitting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<ServiceRequest | null>(null);

  const [alert, setAlert] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    nextStep?: string;
  } | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ requests: ServiceRequest[]; updated_at: string }>('/service-requests');
      setRequests(res.requests);
      setUpdatedAt(res.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (title.trim().length < 4 || details.trim().length < 6) {
      setAlert({
        type: 'error',
        title: 'Incomplete request details',
        message: 'Enter a clear title (at least 4 characters) and instructions (at least 6 characters).',
        nextStep: 'Specify the room cleaning scope or maintenance item.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; request: ServiceRequest }>('/service-requests', {
        method: 'POST',
        body: JSON.stringify({
          category,
          title: title.trim(),
          details: details.trim(),
          preferred_slot: preferredSlot.trim(),
          priority,
        }),
      });
      setAlert({
        type: 'success',
        title: `Logged ${res.request.request_code}`,
        message: res.message,
        nextStep: 'Track progress below as the hostel manager assigns and approves completion.',
      });
      setTitle('');
      setDetails('');
      await loadServices();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Unable to create service request',
        message: err instanceof ApiError ? err.message : 'Check input values and try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>(
        `/service-requests/${cancelTarget.id}/cancel`,
        { method: 'POST' }
      );
      setAlert({ type: 'success', title: 'Request cancelled', message: res.message });
      setCancelTarget(null);
      await loadServices();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Cancellation failed',
        message: err instanceof ApiError ? err.message : 'Unable to cancel request.',
      });
      setCancelTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Room Cleaning & Service"
      subtitle="Submit room cleaning or room maintenance service requests and track approvals"
    >
      <div className="space-y-6">
        {alert && (
          <FormAlert
            type={alert.type}
            title={alert.title}
            message={alert.message}
            nextStep={alert.nextStep}
            onDismiss={() => setAlert(null)}
          />
        )}

        <section className="rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            New Room Cleaning or Service Request
          </h2>

          <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="srv-cat"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Service Type
              </label>
              <select
                id="srv-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as 'CLEANING' | 'ROOM_SERVICE')}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <option value="CLEANING">Room Cleaning</option>
                <option value="ROOM_SERVICE">Room Service &amp; Maintenance</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="srv-slot"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Preferred Time Slot
              </label>
              <input
                id="srv-slot"
                type="text"
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div>
              <label
                htmlFor="srv-priority"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Priority
              </label>
              <select
                id="srv-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'NORMAL' | 'URGENT')}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <option value="NORMAL">Normal</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="srv-title"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Request Summary
              </label>
              <input
                id="srv-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  category === 'CLEANING'
                    ? 'Weekly floor & bathroom cleaning'
                    : 'Desk lamp replacement'
                }
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="md:col-span-3">
              <label
                htmlFor="srv-details"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Detailed Instructions
              </label>
              <textarea
                id="srv-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Include repair description, cleaning scope, or access instructions..."
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-pine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Submit Request</span>
              </button>
            </div>
          </form>
        </section>

        {loading ? (
          <SkeletonTable rows={4} />
        ) : (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                My Submitted Requests ({requests.length})
              </h2>
              {updatedAt && (
                <span className="text-[11px] text-zinc-500">
                  Last updated {formatDateTime(updatedAt)}
                </span>
              )}
            </div>

            {requests.map((req) => (
              <div
                key={req.id}
                className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold">{req.request_code}</span>
                    <CopyButton value={req.request_code} compact />
                    <StatusBadge value={req.category} />
                    <StatusBadge value={req.status} />
                    <StatusBadge value={req.priority} />
                  </div>
                  {req.status === 'OPEN' && (
                    <button
                      type="button"
                      onClick={() => setCancelTarget(req)}
                      className="no-print rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                    >
                      Cancel
                    </button>
                  )}
                </div>

                <h3 className="mt-2 text-sm font-bold text-zinc-900 dark:text-white">{req.title}</h3>
                <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">{req.details}</p>
                <p className="mt-2 text-[11px] text-zinc-500">
                  Slot: {req.preferred_slot} · Last updated {formatDateTime(req.updated_at)}
                  {req.staff_notes ? ` · Staff Note: ${req.staff_notes}` : ''}
                </p>
              </div>
            ))}
          </section>
        )}
      </div>

      <ConfirmModal
        open={cancelTarget !== null}
        title={`Cancel ${cancelTarget?.request_code}?`}
        description="Cancelling removes this ticket from the hostel manager queue."
        tone="danger"
        confirmLabel="Cancel Request"
        loading={submitting}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </AppShell>
  );
}
