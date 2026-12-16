import React, { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Room, RoomChangeRequest } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyButton } from '../../components/ui/CopyButton';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudentRoomChangePage() {
  const [requests, setRequests] = useState<RoomChangeRequest[]>([]);
  const [vacantRooms, setVacantRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const [preferredType, setPreferredType] = useState<'AC' | 'NON_AC'>('AC');
  const [requestedRoomId, setRequestedRoomId] = useState('');
  const [reason, setReason] = useState('');
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<RoomChangeRequest | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [alert, setAlert] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    nextStep?: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, roomRes] = await Promise.all([
        apiRequest<{ requests: RoomChangeRequest[]; updated_at: string }>('/room-change-requests'),
        apiRequest<{ rooms: Room[] }>('/rooms?only_vacant=true&per_page=100'),
      ]);
      setRequests(reqRes.requests);
      setVacantRooms(roomRes.rooms);
      setUpdatedAt(reqRes.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (reason.trim().length < 10) {
      setAlert({
        type: 'error',
        title: 'Reason too brief',
        message: 'Provide at least 10 characters explaining the reason for the room-change request.',
        nextStep: 'Include medical, academic schedule, or block preference details.',
      });
      return;
    }

    setConfirmSubmitOpen(true);
  };

  const handleConfirmSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; request: RoomChangeRequest }>(
        '/room-change-requests',
        {
          method: 'POST',
          body: JSON.stringify({
            preferred_room_type: preferredType,
            requested_room_id: requestedRoomId ? Number(requestedRoomId) : null,
            reason: reason.trim(),
          }),
        }
      );

      setAlert({
        type: 'success',
        title: `Submitted ${res.request.request_code}`,
        message: res.message,
        nextStep: 'The Hostel Manager will review room vacancies and update status history below.',
      });
      setReason('');
      setRequestedRoomId('');
      setConfirmSubmitOpen(false);
      await loadData();
    } catch (err) {
      setConfirmSubmitOpen(false);
      setAlert({
        type: 'error',
        title: 'Submission failed',
        message: err instanceof ApiError ? err.message : 'Unable to submit room-change request.',
        nextStep: 'Verify selected room availability and try again.',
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
        `/room-change-requests/${cancelTarget.id}/cancel`,
        { method: 'POST' }
      );
      setAlert({
        type: 'success',
        title: 'Request cancelled',
        message: res.message,
      });
      setCancelTarget(null);
      await loadData();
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

  const filteredVacant = vacantRooms.filter((r) => r.room_type === preferredType);

  return (
    <AppShell
      title="Room Change Requests"
      subtitle="Request transfer between AC and non-AC hostel rooms and track status updates"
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
            Submit Room-Change Request
          </h2>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Currently showing {filteredVacant.length} vacant {preferredType === 'AC' ? 'AC' : 'Non-AC'} room(s) available for reassignment.
          </p>

          <form onSubmit={handleOpenConfirm} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="rc-type"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Preferred Room Category
              </label>
              <select
                id="rc-type"
                value={preferredType}
                onChange={(e) => {
                  setPreferredType(e.target.value as 'AC' | 'NON_AC');
                  setRequestedRoomId('');
                }}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <option value="AC">AC Room</option>
                <option value="NON_AC">Non-AC Room</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="rc-room"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Specific Vacant Room (Optional)
              </label>
              <select
                id="rc-room"
                value={requestedRoomId}
                onChange={(e) => setRequestedRoomId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <option value="">Any available {preferredType === 'AC' ? 'AC' : 'Non-AC'} room</option>
                {filteredVacant.map((rm) => (
                  <option key={rm.id} value={rm.id}>
                    Tower {rm.block} · {rm.room_number} ({rm.available_beds} bed vacant · Rs {rm.monthly_fee}/mo)
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="rc-reason"
                className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400"
              >
                Reason for Room Change
              </label>
              <textarea
                id="rc-reason"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Explain why a room transfer is requested (minimum 10 characters)..."
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="md:col-span-2">
              <button
                type="submit"
                className="rounded-lg bg-pine-700 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 focus-visible:ring-offset-2"
              >
                Review &amp; Submit Request
              </button>
            </div>
          </form>
        </section>

        {loading ? (
          <SkeletonTable rows={3} />
        ) : (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Request History ({requests.length})
              </h2>
              {updatedAt && (
                <span className="text-[11px] text-zinc-500">
                  Last updated {formatDateTime(updatedAt)}
                </span>
              )}
            </div>

            {requests.length === 0 ? (
              <div className="rounded-xl border border-borderc-light bg-surface-light p-6 text-sm text-zinc-500 dark:border-borderc-dark dark:bg-surface-dark">
                No room-change requests submitted yet.
              </div>
            ) : (
              requests.map((req) => (
                <div
                  key={req.id}
                  className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold">{req.request_code}</span>
                      <CopyButton value={req.request_code} compact />
                      <StatusBadge value={req.status} />
                      <StatusBadge value={req.preferred_room_type} />
                    </div>
                    {['PENDING', 'UNDER_REVIEW'].includes(req.status) && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(req)}
                        className="no-print rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                      >
                        Cancel Request
                      </button>
                    )}
                  </div>
                  <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300">{req.reason}</p>

                  {req.status_history && (
                    <div className="mt-3 border-t border-borderc-light pt-3 dark:border-borderc-dark">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-zinc-500">
                        <History className="h-3.5 w-3.5" />
                        <span>Status Audit Trail</span>
                      </p>
                      <ul className="mt-1.5 space-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                        {req.status_history.map((entry, idx) => (
                          <li key={idx} className="flex justify-between gap-2">
                            <span>
                              <strong>{entry.status}</strong> ({entry.changed_by}): {entry.note}
                            </span>
                            <span className="font-mono text-[11px] text-zinc-400">
                              {formatDateTime(entry.timestamp)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))
            )}
          </section>
        )}
      </div>

      <ConfirmModal
        open={confirmSubmitOpen}
        title="Submit Room-Change Request?"
        description={`Confirm request for a ${preferredType === 'AC' ? 'AC' : 'Non-AC'} room transfer. Hostel management will review bed availability before finalizing reassignment.`}
        confirmLabel="Submit Request"
        loading={submitting}
        onConfirm={handleConfirmSubmit}
        onClose={() => setConfirmSubmitOpen(false)}
      />

      <ConfirmModal
        open={cancelTarget !== null}
        title={`Cancel ${cancelTarget?.request_code}?`}
        description="Cancelling stops hostel review for this room-change request."
        tone="danger"
        confirmLabel="Yes, Cancel Request"
        loading={submitting}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </AppShell>
  );
}
