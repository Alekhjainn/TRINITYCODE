import { useCallback, useEffect, useState } from 'react';
import { Building2, ClipboardCheck, Repeat, UserCheck, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, formatDateTime } from '../../lib/api';
import type { RoomChangeRequest, ServiceRequest, TowerRoomSummary } from '../../types';
import { QrScannerPanel } from '../../components/domain/QrScannerPanel';
import { RoomChangesPanel } from '../../components/domain/RoomChangesPanel';
import { RoomsInventoryPanel } from '../../components/domain/RoomsInventoryPanel';
import { ServiceQueuePanel } from '../../components/domain/ServiceQueuePanel';
import { AppShell } from '../../components/layout/AppShell';
import { SkeletonCards } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function ManagerOverviewPage() {
  const { user, refreshUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [togglingDuty, setTogglingDuty] = useState(false);
  const [stats, setStats] = useState<{
    presentStudents: number;
    absentStudents: number;
    totalStudents: number;
    acRooms: number;
    acVacant: number;
    nonAcRooms: number;
    nonAcVacant: number;
    needsCleaning: number;
    maintenance: number;
    pendingChanges: number;
    openServices: number;
    towers: TowerRoomSummary[];
    updatedAt: string;
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [roomRes, attRes, rcRes, srvRes] = await Promise.all([
        apiRequest<{
          summary: {
            needs_cleaning: number;
            maintenance: number;
            ac: { rooms: number; vacant: number };
            non_ac: { rooms: number; vacant: number };
          };
          towers: TowerRoomSummary[];
          updated_at: string;
        }>('/rooms?per_page=10'),
        apiRequest<{
          counts: { total_students: number; present_today: number; absent_today: number };
        }>('/attendance-summary'),
        apiRequest<{ requests: RoomChangeRequest[] }>('/room-change-requests'),
        apiRequest<{ requests: ServiceRequest[] }>('/service-requests'),
      ]);
      setStats({
        presentStudents: attRes.counts.present_today,
        absentStudents: attRes.counts.absent_today,
        totalStudents: attRes.counts.total_students,
        acRooms: roomRes.summary.ac.rooms,
        acVacant: roomRes.summary.ac.vacant,
        nonAcRooms: roomRes.summary.non_ac.rooms,
        nonAcVacant: roomRes.summary.non_ac.vacant,
        needsCleaning: roomRes.summary.needs_cleaning,
        maintenance: roomRes.summary.maintenance,
        pendingChanges: rcRes.requests.filter((r) =>
          ['PENDING', 'UNDER_REVIEW'].includes(r.status)
        ).length,
        openServices: srvRes.requests.filter((s) =>
          ['OPEN', 'ASSIGNED', 'IN_PROGRESS'].includes(s.status)
        ).length,
        towers: roomRes.towers,
        updatedAt: roomRes.updated_at,
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleToggleDuty = async () => {
    setTogglingDuty(true);
    try {
      await apiRequest('/manager/duty-toggle', { method: 'POST' });
      await refreshUser();
    } finally {
      setTogglingDuty(false);
    }
  };

  return (
    <AppShell
      title="Hostel Manager Portal"
      subtitle="Student attendance (present/absent), 5-tower room vacancies, AC/Non-AC inventory, and cleaning approvals"
    >
      {loading || !stats ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-borderc-light bg-surface-light px-4 py-3 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center gap-2 text-xs">
              <span className="font-semibold text-zinc-700 dark:text-zinc-200">
                Duty Attendance Status:
              </span>
              <StatusBadge value={user?.is_on_duty_today ? 'PRESENT' : 'ABSENT'} />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] text-zinc-500">
                Last updated {formatDateTime(stats.updatedAt)}
              </span>
              <button
                type="button"
                disabled={togglingDuty}
                onClick={handleToggleDuty}
                className="no-print rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-800 disabled:opacity-60"
              >
                {user?.is_on_duty_today ? 'Clock Out Today' : 'Mark Present on Duty'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/manager/scanner"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 transition-colors hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Present / Absent
                </p>
                <UserCheck className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.presentStudents} / {stats.absentStudents}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                Out of {stats.totalStudents} active residents
              </p>
            </Link>

            <Link
              to="/manager/rooms"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 transition-colors hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  AC / Non-AC Vacant Beds
                </p>
                <Building2 className="h-4 w-4 text-sky-600" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.acVacant.toLocaleString()} / {stats.nonAcVacant.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {stats.acRooms.toLocaleString()} AC · {stats.nonAcRooms.toLocaleString()} Non-AC rooms
              </p>
            </Link>

            <Link
              to="/manager/services"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 transition-colors hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Cleaning &amp; Maintenance
                </p>
                <Wrench className="h-4 w-4 text-amber-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.needsCleaning + stats.maintenance} rooms
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {stats.needsCleaning} cleaning · {stats.maintenance} maint · {stats.openServices} requests
              </p>
            </Link>

            <Link
              to="/manager/room-changes"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 transition-colors hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Room Changes
                </p>
                <Repeat className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.pendingChanges}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Pending transfer approvals</p>
            </Link>
          </div>

          {/* 5 Towers Quick Summary */}
          <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Tower Capacity Summary (500 rooms / tower · 3 persons / room)
              </h2>
              <Link
                to="/manager/rooms"
                className="text-xs font-semibold text-pine-700 hover:underline dark:text-orchid-300"
              >
                Inspect All Towers
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {stats.towers.map((t) => (
                <div
                  key={t.tower}
                  className="rounded-lg border border-borderc-light bg-canvas-light p-3 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                >
                  <p className="font-mono font-bold text-zinc-900 dark:text-white">
                    Tower {t.tower} ({t.total_rooms} rooms)
                  </p>
                  <p className="mt-1 font-mono text-emerald-700 dark:text-emerald-400">
                    {t.vacant.toLocaleString()} vacant beds
                  </p>
                  <p className="text-[11px] text-zinc-500">
                    AC: {t.ac_rooms} · Non-AC: {t.non_ac_rooms}
                  </p>
                  <p className="text-[11px] text-amber-700 dark:text-amber-400">
                    Needs Clean: {t.needs_cleaning} · Maint: {t.maintenance}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <div className="rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Hostel Desk Quick Actions
              </h2>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/manager/scanner"
                className="rounded-lg border border-borderc-light bg-canvas-light px-4 py-3 text-xs font-semibold hover:border-pine-600 dark:border-borderc-dark dark:bg-canvas-dark"
              >
                Verify Attendance QR &amp; Present/Absent List
              </Link>
              <Link
                to="/manager/services"
                className="rounded-lg border border-borderc-light bg-canvas-light px-4 py-3 text-xs font-semibold hover:border-pine-600 dark:border-borderc-dark dark:bg-canvas-dark"
              >
                Approve Room Cleaning &amp; Maintenance
              </Link>
              <Link
                to="/manager/room-changes"
                className="rounded-lg border border-borderc-light bg-canvas-light px-4 py-3 text-xs font-semibold hover:border-pine-600 dark:border-borderc-dark dark:bg-canvas-dark"
              >
                Approve / Reject Room Changes
              </Link>
              <Link
                to="/manager/rooms"
                className="rounded-lg border border-borderc-light bg-canvas-light px-4 py-3 text-xs font-semibold hover:border-pine-600 dark:border-borderc-dark dark:bg-canvas-dark"
              >
                Browse Towers T1 to T5 Vacancies
              </Link>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export function ManagerRoomsPage() {
  return (
    <AppShell
      title="Towers T1 to T5 & Vacancies"
      subtitle="500 rooms per tower (3 beds/room), AC and Non-AC breakdown, and room cleaning/maintenance state"
    >
      <RoomsInventoryPanel />
    </AppShell>
  );
}

export function ManagerServicesPage() {
  return (
    <AppShell
      title="Room Cleaning & Service Approvals"
      subtitle="Inspect rooms needing cleaning or maintenance and approve room service requests"
    >
      <ServiceQueuePanel />
    </AppShell>
  );
}

export function ManagerRoomChangesPage() {
  return (
    <AppShell
      title="Room-Change Approvals"
      subtitle="Review room transfer requests with auditable status history"
    >
      <RoomChangesPanel />
    </AppShell>
  );
}

export function ManagerScannerPage() {
  return (
    <AppShell
      title="Present / Absent & Attendance QR"
      subtitle="Real-time count of present and absent students plus Attendance QR verification"
    >
      <QrScannerPanel />
    </AppShell>
  );
}
