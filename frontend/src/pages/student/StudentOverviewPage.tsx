import { useCallback, useEffect, useState } from 'react';
import { Building2, History, QrCode, Repeat, UserCheck, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { Link } from 'react-router-dom';
import { apiRequest, formatDateTime } from '../../lib/api';
import type { AttendanceEvent, Room, RoomChangeRequest } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { CopyButton } from '../../components/ui/CopyButton';
import { SkeletonCards, SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

interface StudentOverviewResponse {
  generated_at: string;
  profile: {
    id: number;
    name: string;
    email: string;
    student_id: string;
    department?: string;
    phone?: string;
    present_today: boolean;
    updated_at?: string;
  };
  room: Room | null;
  roommates: Array<{ id: number; name: string; student_id: string; department?: string }>;
  qr_passes: {
    attendance: { type: 'ATTENDANCE'; label: string; payload: string };
  };
  attendance_events: AttendanceEvent[];
  room_change_requests: RoomChangeRequest[];
  counts: {
    active_room_changes: number;
    open_services: number;
    upcoming_bookings: number;
    active_rentals: number;
  };
}

export function StudentOverviewPage() {
  const [data, setData] = useState<StudentOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<StudentOverviewResponse>('/student/overview');
      setData(res);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <AppShell
      title="Student Dashboard"
      subtitle="Personal resident profile, Attendance QR pass, room details, and request history"
    >
      {loading || !data ? (
        <div className="space-y-6">
          <SkeletonCards count={4} />
          <SkeletonTable rows={5} />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Prominent Student Identity Banner (Deep Eggplant + Pastel Orchid) */}
          <section className="print-card rounded-2xl border border-pine-800/30 bg-pine-700 p-6 text-orchid-50 shadow-sm sm:p-7 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-widest text-orchid-200">
                  Resident Student Profile
                </p>
                <h2 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                  {data.profile.name}
                </h2>
                <div className="flex flex-wrap items-center gap-3 pt-1 text-sm text-orchid-100">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-orchid-300/30 bg-pine-800 px-3 py-1 font-mono text-xs font-semibold text-orchid-100">
                    ID: {data.profile.student_id}
                  </span>
                  {data.profile.department && (
                    <span className="text-sm font-medium text-orchid-100">
                      {data.profile.department}
                    </span>
                  )}
                  <span className="text-xs text-orchid-200/90">{data.profile.email}</span>
                </div>
              </div>

              <div className="flex flex-col items-start gap-2 sm:items-end">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold tracking-wide ${
                    data.profile.present_today
                      ? 'bg-orchid-200 text-pine-800'
                      : 'border border-orchid-300/40 bg-pine-800 text-orchid-100'
                  }`}
                >
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>
                    {data.profile.present_today
                      ? 'ATTENDANCE MARKED PRESENT'
                      : 'ATTENDANCE NOT MARKED'}
                  </span>
                </span>
                {data.room && (
                  <p className="font-mono text-xs font-semibold text-orchid-200">
                    Tower {data.room.block} · Room {data.room.room_number} ({data.room.room_type})
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Personal Quick Status Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 shadow-sm dark:border-borderc-dark dark:bg-surface-dark">
              <p className="text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                Student ID (Sports &amp; Rentals)
              </p>
              <div className="mt-2 flex items-center gap-2">
                <p className="font-mono text-xl font-bold text-[#24132B] dark:text-white">
                  {data.profile.student_id}
                </p>
                <CopyButton value={data.profile.student_id} compact />
              </div>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-orchid-200/80">
                Use this ID for court bookings &amp; gear rentals
              </p>
            </div>

            <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 shadow-sm dark:border-borderc-dark dark:bg-surface-dark">
              <p className="text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                Assigned Room
              </p>
              <p className="mt-2 font-mono text-xl font-bold text-[#24132B] dark:text-white">
                {data.room ? data.room.room_number : 'Unassigned'}
              </p>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-orchid-200/80">
                {data.room
                  ? `Tower ${data.room.block} · ${data.room.room_type} (${data.room.capacity}-bed)`
                  : 'Submit room request'}
              </p>
            </div>

            <Link
              to="/student/services"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 shadow-sm transition-colors hover:border-pine-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-surface-dark dark:hover:border-orchid-400"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                Open Cleaning &amp; Service
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#24132B] dark:text-white">
                {data.counts.open_services}
              </p>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-orchid-200/80">
                Personal room requests
              </p>
            </Link>

            <Link
              to="/student/sports"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 shadow-sm transition-colors hover:border-pine-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-surface-dark dark:hover:border-orchid-400"
            >
              <p className="text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                Sports Bookings &amp; Rentals
              </p>
              <p className="mt-2 font-display text-2xl font-bold tabular-nums text-[#24132B] dark:text-white">
                {data.counts.upcoming_bookings} / {data.counts.active_rentals}
              </p>
              <p className="mt-1.5 text-xs text-zinc-600 dark:text-orchid-200/80">
                Bookings / active gear rentals
              </p>
            </Link>
          </div>

          {/* Personal Attendance QR + Room Details */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Only Attendance QR */}
            <section className="print-card rounded-2xl border border-orchid-200 bg-surface-light p-6 shadow-sm lg:col-span-5 dark:border-borderc-dark dark:bg-surface-dark">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-pine-50 px-2.5 py-1 text-xs font-semibold text-pine-700 dark:bg-pine-800 dark:text-orchid-200">
                    <UserCheck className="h-3.5 w-3.5" />
                    <span>
                      {data.profile.present_today ? 'MARKED PRESENT TODAY' : 'ATTENDANCE QR'}
                    </span>
                  </span>
                  <h2 className="mt-2.5 text-lg font-bold text-[#24132B] dark:text-white">
                    Personal Attendance QR
                  </h2>
                  <p className="mt-1 text-xs text-zinc-600 dark:text-orchid-200/80">
                    Present this QR pass for hostel attendance verification.
                  </p>
                </div>
                <QrCode className="h-5 w-5 text-pine-700 dark:text-orchid-300" />
              </div>

              <div className="mt-5 flex flex-col items-center gap-4 rounded-xl border border-borderc-light bg-canvas-light p-5 dark:border-borderc-dark dark:bg-canvas-dark">
                <div className="rounded-xl border border-orchid-200 bg-surface-light p-3 shadow-sm dark:border-borderc-dark">
                  <QRCodeSVG
                    value={data.qr_passes.attendance.payload}
                    size={160}
                    fgColor="#451F4F"
                    bgColor="#FCF7FA"
                    level="M"
                  />
                </div>
                <div className="w-full space-y-2 text-center">
                  <p className="text-base font-bold text-[#24132B] dark:text-white">
                    {data.profile.name}
                  </p>
                  <p className="font-mono text-xs text-pine-600 dark:text-orchid-300">
                    {data.profile.student_id}
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <code className="max-w-full truncate rounded border border-borderc-light bg-surface-light px-2.5 py-1 font-mono text-[11px] text-[#24132B] dark:border-borderc-dark dark:bg-surface-dark dark:text-orchid-100">
                      {data.qr_passes.attendance.payload}
                    </code>
                    <CopyButton value={data.qr_passes.attendance.payload} label="Copy QR" />
                  </div>
                </div>
              </div>
            </section>

            {/* Personal Room Details */}
            <section className="print-card rounded-2xl border border-borderc-light bg-surface-light p-6 shadow-sm lg:col-span-7 dark:border-borderc-dark dark:bg-surface-dark">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
                  <h2 className="text-lg font-bold text-[#24132B] dark:text-white">
                    Room Allocation &amp; Roommates
                  </h2>
                </div>
                <span className="text-[11px] text-zinc-500 dark:text-orchid-200/70">
                  Last updated {formatDateTime(data.generated_at)}
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2">
                <div className="space-y-2.5 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                    Hostel Room (Capacity 3)
                  </p>
                  {data.room ? (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-lg font-bold text-[#24132B] dark:text-white">
                          Tower {data.room.block} · {data.room.room_number}
                        </span>
                        <StatusBadge value={data.room.room_type} />
                      </div>
                      <p className="text-xs text-zinc-600 dark:text-orchid-100/80">
                        Floor {data.room.floor} · {data.room.capacity} persons per room
                      </p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {(data.room.amenities ?? []).map((item) => (
                          <span
                            key={item}
                            className="rounded-md border border-borderc-light bg-canvas-light px-2.5 py-0.5 text-xs font-medium text-[#24132B] dark:border-borderc-dark dark:bg-canvas-dark dark:text-orchid-100"
                          >
                            {item}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-xs text-zinc-500">No room assigned yet.</p>
                  )}
                </div>

                <div className="space-y-2.5 text-sm">
                  <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-pine-600 dark:text-orchid-300">
                    <Users className="h-3.5 w-3.5" />
                    <span>Assigned Roommates</span>
                  </div>
                  {data.roommates.length > 0 ? (
                    <ul className="space-y-2">
                      {data.roommates.map((rm) => (
                        <li
                          key={rm.id}
                          className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                        >
                          <p className="font-semibold text-[#24132B] dark:text-white">{rm.name}</p>
                          <p className="font-mono text-[11px] text-pine-600 dark:text-orchid-300">
                            {rm.student_id} · {rm.department}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-zinc-500">No roommates currently assigned.</p>
                  )}
                </div>
              </div>
            </section>
          </div>

          {/* Room Change Requests with History on Student Dashboard */}
          <section className="print-card rounded-2xl border border-borderc-light bg-surface-light p-6 shadow-sm dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Repeat className="h-4 w-4 text-orchid-600 dark:text-orchid-300" />
                <h2 className="text-lg font-bold text-[#24132B] dark:text-white">
                  My Room Change Requests &amp; History ({data.room_change_requests.length})
                </h2>
              </div>
              <Link
                to="/student/room-change"
                className="no-print rounded-lg bg-pine-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-pine-800"
              >
                New Room Change Request
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {data.room_change_requests.length === 0 ? (
                <p className="text-xs text-zinc-500">No room change requests submitted yet.</p>
              ) : (
                data.room_change_requests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-borderc-light bg-canvas-light p-4 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono font-bold text-[#24132B] dark:text-white">
                          {req.request_code}
                        </span>
                        <CopyButton value={req.request_code} compact />
                        <StatusBadge value={req.status} />
                        <StatusBadge value={req.preferred_room_type} />
                      </div>
                      <span className="font-mono text-pine-700 dark:text-orchid-200">
                        {req.current_room ? `From ${req.current_room.room_number}` : ''}
                        {req.requested_room ? ` → To ${req.requested_room.room_number}` : ''}
                      </span>
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-[#24132B] dark:text-orchid-50">
                      {req.reason}
                    </p>

                    {req.status_history && req.status_history.length > 0 && (
                      <div className="mt-3 border-t border-borderc-light pt-2.5 dark:border-borderc-dark">
                        <p className="flex items-center gap-1 text-[11px] font-semibold uppercase text-pine-600 dark:text-orchid-300">
                          <History className="h-3 w-3" />
                          <span>Status History</span>
                        </p>
                        <ul className="mt-1.5 space-y-1 text-xs text-zinc-700 dark:text-orchid-100/80">
                          {req.status_history.map((entry, idx) => (
                            <li key={idx} className="flex flex-wrap justify-between gap-2">
                              <span>
                                <strong>{entry.status}</strong> ({entry.changed_by}): {entry.note}
                              </span>
                              <span className="font-mono text-[11px] text-zinc-500 dark:text-orchid-300/70">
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
            </div>
          </section>

          {/* Personal Attendance History */}
          <section className="print-card rounded-2xl border border-borderc-light bg-surface-light p-6 shadow-sm dark:border-borderc-dark dark:bg-surface-dark">
            <h3 className="text-base font-bold text-[#24132B] dark:text-white">
              My Attendance History ({data.attendance_events.length})
            </h3>
            <div className="mt-3 space-y-2">
              {data.attendance_events.length === 0 ? (
                <p className="text-xs text-zinc-500">No personal attendance scans recorded yet.</p>
              ) : (
                data.attendance_events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-center justify-between rounded-lg border border-borderc-light bg-canvas-light p-3 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold">{ev.event_code}</span>
                      <StatusBadge value={ev.status} />
                    </div>
                    <span className="font-mono text-[11px] text-zinc-600 tabular-nums dark:text-orchid-200/80">
                      {formatDateTime(ev.recorded_at)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}
