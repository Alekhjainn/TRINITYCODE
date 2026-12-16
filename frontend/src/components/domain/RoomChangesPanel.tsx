import { useCallback, useEffect, useState } from 'react';
import { History } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Room, RoomChangeRequest } from '../../types';
import { ConfirmModal } from '../ui/ConfirmModal';
import { CopyButton } from '../ui/CopyButton';
import { FormAlert } from '../ui/FormAlert';
import { SkeletonTable } from '../ui/Skeleton';
import { StatusBadge } from '../ui/StatusBadge';

export function RoomChangesPanel() {
  const [requests, setRequests] = useState<RoomChangeRequest[]>([]);
  const [vacantRooms, setVacantRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const [selectedRooms, setSelectedRooms] = useState<Record<number, string>>({});
  const [notesByReq, setNotesByReq] = useState<Record<number, string>>({});
  const [pendingAction, setPendingAction] = useState<{
    req: RoomChangeRequest;
    status: 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
  } | null>(null);
  const [processing, setProcessing] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [reqRes, roomRes] = await Promise.all([
        apiRequest<{ requests: RoomChangeRequest[]; updated_at: string }>('/room-change-requests'),
        apiRequest<{ rooms: Room[] }>('/rooms?only_vacant=true'),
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

  const executeDecision = async () => {
    if (!pendingAction) return;
    setProcessing(true);
    setAlert(null);

    const { req, status } = pendingAction;
    const targetRoomId = selectedRooms[req.id]
      ? Number(selectedRooms[req.id])
      : req.requested_room?.id;

    try {
      const res = await apiRequest<{ message: string }>(`/room-change-requests/${req.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          target_room_id: status === 'APPROVED' ? targetRoomId : undefined,
          review_notes: notesByReq[req.id] || undefined,
        }),
      });
      setAlert({ type: 'success', title: 'Decision recorded', message: res.message });
      setPendingAction(null);
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Action failed',
        message: err instanceof ApiError ? err.message : 'Unable to update room-change request.',
      });
      setPendingAction(null);
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return <SkeletonTable rows={5} />;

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
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          {requests.length} total room-change request(s)
        </p>
        {updatedAt && (
          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
            Last updated {formatDateTime(updatedAt)}
          </p>
        )}
      </div>

      {requests.length === 0 ? (
        <div className="rounded-xl border border-borderc-light bg-surface-light p-8 text-center text-sm text-zinc-500 dark:border-borderc-dark dark:bg-surface-dark">
          No room-change requests found.
        </div>
      ) : (
        <div className="space-y-4">
          {requests.map((req) => {
            const isFinal = ['APPROVED', 'REJECTED', 'CANCELLED'].includes(req.status);
            return (
              <div
                key={req.id}
                className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-zinc-900 dark:text-white">
                        {req.request_code}
                      </span>
                      <CopyButton value={req.request_code} compact />
                      <StatusBadge value={req.status} />
                      <StatusBadge value={req.preferred_room_type} />
                    </div>
                    <p className="mt-1.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      {req.student?.name}{' '}
                      <span className="font-mono text-xs font-normal text-zinc-500">
                        ({req.student?.student_id})
                      </span>
                    </p>
                    <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-300">
                      Current: {req.current_room ? `${req.current_room.block} · ${req.current_room.room_number}` : 'Unassigned'} | Requested:{' '}
                      {req.requested_room ? `${req.requested_room.block} · ${req.requested_room.room_number}` : `Any ${req.preferred_room_type}`}
                    </p>
                    <p className="mt-2 rounded-lg bg-canvas-light p-3 text-xs leading-relaxed text-zinc-700 dark:bg-canvas-dark dark:text-zinc-300">
                      {req.reason}
                    </p>
                  </div>

                  {!isFinal && (
                    <div className="no-print w-full shrink-0 space-y-2.5 sm:w-72">
                      <div>
                        <label className="block text-[11px] font-semibold uppercase text-zinc-500">
                          Assign Vacant Room
                        </label>
                        <select
                          value={selectedRooms[req.id] ?? (req.requested_room?.id ? String(req.requested_room.id) : '')}
                          onChange={(e) =>
                            setSelectedRooms((prev) => ({ ...prev, [req.id]: e.target.value }))
                          }
                          className="mt-1 w-full rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                        >
                          <option value="">Auto-assign matching {req.preferred_room_type}</option>
                          {vacantRooms.map((rm) => (
                            <option key={rm.id} value={rm.id}>
                              {rm.room_number} ({rm.room_type} · {rm.available_beds} vacant)
                            </option>
                          ))}
                        </select>
                      </div>

                      <input
                        type="text"
                        placeholder="Review notes..."
                        value={notesByReq[req.id] ?? ''}
                        onChange={(e) =>
                          setNotesByReq((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                      />

                      <div className="flex gap-2">
                        {req.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => setPendingAction({ req, status: 'UNDER_REVIEW' })}
                            className="flex-1 rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
                          >
                            Review
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPendingAction({ req, status: 'APPROVED' })}
                          className="flex-1 rounded-lg bg-pine-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => setPendingAction({ req, status: 'REJECTED' })}
                          className="flex-1 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {req.status_history && req.status_history.length > 0 && (
                  <div className="mt-4 border-t border-borderc-light pt-3 dark:border-borderc-dark">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                      <History className="h-3.5 w-3.5" />
                      <span>Auditable Status History</span>
                    </div>
                    <ul className="mt-2 space-y-1.5 text-xs">
                      {req.status_history.map((entry, idx) => (
                        <li
                          key={idx}
                          className="flex flex-wrap items-center justify-between gap-2 text-zinc-600 dark:text-zinc-300"
                        >
                          <span>
                            <strong className="font-semibold">{entry.status}</strong> by{' '}
                            {entry.changed_by} ({entry.role}): {entry.note}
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
            );
          })}
        </div>
      )}

      <ConfirmModal
        open={pendingAction !== null}
        title={
          pendingAction?.status === 'APPROVED'
            ? `Approve ${pendingAction.req.request_code}?`
            : pendingAction?.status === 'REJECTED'
              ? `Reject ${pendingAction.req.request_code}?`
              : `Mark ${pendingAction?.req.request_code} Under Review?`
        }
        description={
          pendingAction?.status === 'APPROVED'
            ? `Approving will immediately reassign ${pendingAction.req.student?.name} to the selected room and append to the audit log.`
            : 'This status update will be recorded in the auditable status history.'
        }
        tone={pendingAction?.status === 'REJECTED' ? 'danger' : 'primary'}
        confirmLabel={pendingAction?.status === 'APPROVED' ? 'Approve & Reassign' : 'Confirm Update'}
        loading={processing}
        onConfirm={executeDecision}
        onClose={() => setPendingAction(null)}
      />
    </div>
  );
}
