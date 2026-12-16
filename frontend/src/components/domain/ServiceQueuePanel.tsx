import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Wrench } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Room, ServiceRequest } from '../../types';
import { CopyButton } from '../ui/CopyButton';
import { FormAlert } from '../ui/FormAlert';
import { SkeletonTable } from '../ui/Skeleton';
import { StatusBadge } from '../ui/StatusBadge';

export function ServiceQueuePanel() {
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [flaggedRooms, setFlaggedRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [notesById, setNotesById] = useState<Record<number, string>>({});
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const loadServices = useCallback(async () => {
    setLoading(true);
    try {
      const [srvRes, cleanRoomsRes, maintRoomsRes] = await Promise.all([
        apiRequest<{ requests: ServiceRequest[]; updated_at: string }>('/service-requests'),
        apiRequest<{ rooms: Room[] }>('/rooms?status=NEEDS_CLEANING&per_page=50'),
        apiRequest<{ rooms: Room[] }>('/rooms?status=MAINTENANCE&per_page=50'),
      ]);
      setRequests(srvRes.requests);
      setFlaggedRooms([...cleanRoomsRes.rooms, ...maintRoomsRes.rooms]);
      setUpdatedAt(srvRes.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadServices();
  }, [loadServices]);

  const handleStatusUpdate = async (
    req: ServiceRequest,
    status: 'ASSIGNED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'
  ) => {
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>(`/service-requests/${req.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          staff_notes: notesById[req.id] || undefined,
        }),
      });
      setAlert({ type: 'success', title: 'Request updated', message: res.message });
      await loadServices();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Update failed',
        message: err instanceof ApiError ? err.message : 'Unable to update service status.',
      });
    }
  };

  const handleApproveRoomCondition = async (room: Room) => {
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>(`/rooms/${room.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'AVAILABLE' }),
      });
      setAlert({ type: 'success', title: 'Room approved', message: res.message });
      await loadServices();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Approval failed',
        message: err instanceof ApiError ? err.message : 'Unable to update room status.',
      });
    }
  };

  const filtered = requests.filter((r) => categoryFilter === 'ALL' || r.category === categoryFilter);

  if (loading) return <SkeletonTable rows={5} />;

  return (
    <div className="space-y-6">
      {alert && (
        <FormAlert
          type={alert.type}
          title={alert.title}
          message={alert.message}
          onDismiss={() => setAlert(null)}
        />
      )}

      {/* Rooms Needing Cleaning or Maintenance */}
      <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-amber-700 dark:text-amber-400" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Rooms Needing Cleaning or Maintenance ({flaggedRooms.length})
            </h2>
          </div>
          {updatedAt && (
            <span className="text-[11px] text-zinc-500">
              Last updated {formatDateTime(updatedAt)}
            </span>
          )}
        </div>

        {flaggedRooms.length === 0 ? (
          <p className="mt-3 text-xs text-emerald-700 dark:text-emerald-400">
            All 2,500 hostel rooms are currently clean and operational.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {flaggedRooms.map((room) => (
              <div
                key={room.id}
                className="flex items-center justify-between rounded-lg border border-borderc-light bg-canvas-light p-3 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-zinc-900 dark:text-white">
                      {room.room_number}
                    </span>
                    <StatusBadge value={room.room_type} />
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    <span className="text-[11px] text-zinc-500">Tower {room.block}</span>
                    <StatusBadge value={room.status} />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleApproveRoomCondition(room)}
                  className="no-print rounded-md bg-pine-700 px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-pine-800"
                >
                  {room.status === 'NEEDS_CLEANING' ? 'Approve Clean' : 'Mark Repaired'}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Student Cleaning & Room Service Approvals */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <Wrench className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Room Cleaning &amp; Service Approvals ({filtered.length})
            </h2>
          </div>

          <div className="no-print flex flex-wrap gap-2">
            {(['ALL', 'CLEANING', 'ROOM_SERVICE'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  categoryFilter === cat
                    ? 'border-pine-700 bg-pine-700 text-white'
                    : 'border-borderc-light bg-white text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-300'
                }`}
              >
                {cat === 'ALL' ? 'All Requests' : cat === 'CLEANING' ? 'Room Cleaning' : 'Room Service'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {filtered.map((req) => {
            const isFinal = ['COMPLETED', 'CANCELLED'].includes(req.status);
            return (
              <div
                key={req.id}
                className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark"
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold">{req.request_code}</span>
                      <CopyButton value={req.request_code} compact />
                      <StatusBadge value={req.category} />
                      <StatusBadge value={req.status} />
                      <StatusBadge value={req.priority} />
                    </div>
                    <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{req.title}</h3>
                    <p className="text-xs text-zinc-600 dark:text-zinc-300">{req.details}</p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Tower {req.room?.block} · Room{' '}
                      <strong className="font-mono">{req.room?.room_number ?? 'N/A'}</strong> ·
                      Student: {req.student?.name} ({req.student?.student_id}) · Slot:{' '}
                      {req.preferred_slot ?? 'Any'}
                    </p>
                    <p className="text-[11px] text-zinc-400">
                      Updated {formatDateTime(req.updated_at)}
                      {req.staff_notes ? ` · Note: ${req.staff_notes}` : ''}
                    </p>
                  </div>

                  {!isFinal && (
                    <div className="no-print w-full shrink-0 space-y-2 lg:w-72">
                      <input
                        type="text"
                        placeholder="Approval / housekeeping note..."
                        value={notesById[req.id] ?? ''}
                        onChange={(e) =>
                          setNotesById((prev) => ({ ...prev, [req.id]: e.target.value }))
                        }
                        className="w-full rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                      />
                      <div className="flex flex-wrap gap-1.5">
                        {req.status === 'OPEN' && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'ASSIGNED')}
                            className="rounded-md border border-borderc-light bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
                          >
                            Assign Crew
                          </button>
                        )}
                        {['OPEN', 'ASSIGNED'].includes(req.status) && (
                          <button
                            type="button"
                            onClick={() => handleStatusUpdate(req, 'IN_PROGRESS')}
                            className="rounded-md bg-sky-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-800"
                          >
                            Start Work
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleStatusUpdate(req, 'COMPLETED')}
                          className="rounded-md bg-pine-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-pine-800"
                        >
                          Approve &amp; Complete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
