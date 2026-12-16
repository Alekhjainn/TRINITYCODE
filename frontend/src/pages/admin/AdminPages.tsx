import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  Dumbbell,
  Eye,
  EyeOff,
  MessageSquarePlus,
  QrCode,
  Repeat,
  UserCheck,
  UserPlus,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Room, RoleSlug, TowerAttendanceSummary } from '../../types';
import { FaqRequestsPanel } from '../../components/domain/FaqRequestsPanel';
import { QrScannerPanel } from '../../components/domain/QrScannerPanel';
import { RoomChangesPanel } from '../../components/domain/RoomChangesPanel';
import { RoomsInventoryPanel } from '../../components/domain/RoomsInventoryPanel';
import { ServiceQueuePanel } from '../../components/domain/ServiceQueuePanel';
import { AppShell } from '../../components/layout/AppShell';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonCards, SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { SportsBookingsPage } from '../sports/SportsPages';

interface AdminOverviewResponse {
  generated_at: string;
  hostel_managers: {
    total: number;
    present_today: number;
  };
  tower_attendance: TowerAttendanceSummary[];
  students_attendance: {
    total_students: number;
    present_today: number;
    absent_today: number;
  };
  rooms: {
    total_rooms: number;
    total_beds: number;
    occupied_beds: number;
    vacant_beds: number;
    needs_cleaning: number;
    maintenance_rooms: number;
    ac: { rooms: number; vacant: number };
    non_ac: { rooms: number; vacant: number };
  };
  room_changes: {
    pending: number;
    under_review: number;
    approved: number;
    rejected: number;
    total: number;
  };
  faq_requests: {
    open: number;
    answered: number;
    published: number;
    total: number;
  };
  services: { open: number; in_progress: number; completed: number; total: number };
  sports: {
    active_courts: number;
    total_courts: number;
    pending_bookings: number;
    approved_bookings: number;
    equipment_items: number;
    active_rentals: number;
  };
  users_by_role: Array<{ id: number; slug: RoleSlug; name: string; users_count: number }>;
}

export function AdminOverviewPage() {
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiRequest<AdminOverviewResponse>('/admin/overview');
        setData(res);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <AppShell
      title="Admin Operations Overview"
      subtitle="Hostel managers present, tower-wise student attendance, room-change requests, and FAQ requests"
    >
      {loading || !data ? (
        <SkeletonCards count={6} />
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <span className="text-[11px] text-zinc-500">
              Last updated {formatDateTime(data.generated_at)}
            </span>
          </div>

          {/* Primary Admin Metrics */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/users"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  Hostel Managers Present
                </p>
                <UserCheck className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {data.hostel_managers.present_today} / {data.hostel_managers.total}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Checked in on duty today</p>
            </Link>

            <Link
              to="/admin/attendance"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  Students Present Today
                </p>
                <QrCode className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {data.students_attendance.present_today} / {data.students_attendance.total_students}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.students_attendance.absent_today} absent across T1 to T5
              </p>
            </Link>

            <Link
              to="/admin/room-changes"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  Room Change Requests
                </p>
                <Repeat className="h-4 w-4 text-amber-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {data.room_changes.total}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.room_changes.pending + data.room_changes.under_review} pending/review ·{' '}
                {data.room_changes.approved} approved
              </p>
            </Link>

            <Link
              to="/admin/faq-requests"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">FAQ Requests</p>
                <MessageSquarePlus className="h-4 w-4 text-sky-700 dark:text-sky-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {data.faq_requests.total}
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.faq_requests.open} open · {data.faq_requests.answered} answered ·{' '}
                {data.faq_requests.published} published
              </p>
            </Link>
          </div>

          {/* Students Present in Each Tower (T1..T5) */}
          <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                Students Present in Each Tower (T1 to T5)
              </h2>
              <Link
                to="/admin/attendance"
                className="text-xs font-semibold text-pine-700 hover:underline dark:text-orchid-300"
              >
                Open Attendance Roster
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {data.tower_attendance.map((t) => (
                <div
                  key={t.tower}
                  className="rounded-lg border border-borderc-light bg-canvas-light p-4 dark:border-borderc-dark dark:bg-canvas-dark"
                >
                  <p className="font-mono text-xs font-bold uppercase text-zinc-500">
                    Tower {t.tower}
                  </p>
                  <p className="mt-1.5 font-mono text-xl font-bold tabular-nums text-zinc-900 dark:text-white">
                    {t.present_today} / {t.total_students}
                  </p>
                  <p className="mt-1 text-[11px] text-zinc-500">
                    {t.present_today} present · {t.absent_today} absent
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Secondary Operational Links */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/admin/rooms"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  5 Towers Inventory
                </p>
                <Building2 className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">
                {data.rooms.total_rooms.toLocaleString()} rooms
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.rooms.vacant_beds.toLocaleString()} vacant beds · {data.rooms.needs_cleaning}{' '}
                need cleaning
              </p>
            </Link>

            <Link
              to="/admin/services"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  Cleaning &amp; Services
                </p>
                <Wrench className="h-4 w-4 text-sky-700" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">
                {data.services.open + data.services.in_progress} active
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.services.open} open · {data.services.completed} completed
              </p>
            </Link>

            <Link
              to="/admin/sports"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">
                  Sports Oversight
                </p>
                <Dumbbell className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">
                {data.sports.active_courts}/{data.sports.total_courts} courts
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.sports.pending_bookings} pending bookings · {data.sports.active_rentals} rentals
              </p>
            </Link>

            <Link
              to="/admin/users"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">Users &amp; Roles</p>
                <Users className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
              </div>
              <p className="mt-2 font-mono text-xl font-bold tabular-nums">
                {data.users_by_role.reduce((acc, r) => acc + r.users_count, 0)} accounts
              </p>
              <p className="mt-1 text-xs text-zinc-500">
                {data.users_by_role.map((r) => `${r.name}: ${r.users_count}`).join(' · ')}
              </p>
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export function AdminRoomsPage() {
  return (
    <AppShell
      title="Admin · Towers & Occupancy"
      subtitle="Towers T1 to T5 room inventory, vacancies, and cleaning/maintenance status"
    >
      <RoomsInventoryPanel />
    </AppShell>
  );
}

export function AdminRoomChangesPage() {
  return (
    <AppShell title="Admin · Room Changes" subtitle="Full oversight of student room-change requests">
      <RoomChangesPanel />
    </AppShell>
  );
}

export function AdminAttendancePage() {
  return (
    <AppShell
      title="Admin · Attendance QR & Roster"
      subtitle="Present and absent student counts and Attendance QR verification"
    >
      <QrScannerPanel />
    </AppShell>
  );
}

export function AdminServicesPage() {
  return (
    <AppShell
      title="Admin · Cleaning & Room Services"
      subtitle="Rooms needing cleaning/maintenance and student cleaning approvals"
    >
      <ServiceQueuePanel />
    </AppShell>
  );
}

export function AdminFaqRequestsPage() {
  return (
    <AppShell
      title="Admin · FAQ Requests"
      subtitle="Review, answer, and publish user-submitted FAQ questions"
    >
      <FaqRequestsPanel />
    </AppShell>
  );
}

export function AdminSportsPage() {
  return <SportsBookingsPage />;
}

interface AdminUserRow {
  id: number;
  name: string;
  email: string;
  student_id?: string | null;
  staff_id?: string | null;
  department?: string | null;
  is_active: boolean;
  role?: { slug: RoleSlug; name: string };
  room?: Room | null;
}

export function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [roleSlug, setRoleSlug] = useState<RoleSlug>('student');
  const [studentId, setStudentId] = useState('');
  const [staffId, setStaffId] = useState('');
  const [roomId, setRoomId] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, rRes] = await Promise.all([
        apiRequest<{ users: AdminUserRow[]; updated_at: string }>('/admin/users'),
        apiRequest<{ rooms: Room[] }>('/rooms?only_vacant=true&per_page=100'),
      ]);
      setUsers(uRes.users);
      setRooms(rRes.rooms);
      setUpdatedAt(uRes.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>('/admin/users', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          password,
          role_slug: roleSlug,
          student_id: roleSlug === 'student' ? studentId : null,
          staff_id: roleSlug !== 'student' ? staffId : null,
          room_id: roleSlug === 'student' && roomId ? Number(roomId) : null,
        }),
      });
      setAlert({ type: 'success', title: 'User created', message: res.message });
      setName('');
      setEmail('');
      setPassword('');
      setStudentId('');
      setStaffId('');
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'User creation failed',
        message: err instanceof ApiError ? err.message : 'Unable to create user.',
      });
    }
  };

  const handleToggleActive = async (u: AdminUserRow) => {
    try {
      const res = await apiRequest<{ message: string }>(`/admin/users/${u.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !u.is_active }),
      });
      setAlert({ type: 'success', title: 'Access updated', message: res.message });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Update failed',
        message: err instanceof ApiError ? err.message : 'Unable to update user status.',
      });
    }
  };

  return (
    <AppShell title="Admin · Users & Roles" subtitle="Manage campus accounts, role assignments, and access">
      <div className="space-y-6">
        {alert && (
          <FormAlert
            type={alert.type}
            title={alert.title}
            message={alert.message}
            onDismiss={() => setAlert(null)}
          />
        )}

        <section className="rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
          <div className="flex items-center gap-2">
            <UserPlus className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
            <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
              Create Campus Account
            </h2>
          </div>

          <form onSubmit={handleCreateUser} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <input
              required
              placeholder="Full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <div className="relative">
              <input
                required
                minLength={8}
                type={showPass ? 'text' : 'password'}
                placeholder="Password (min 8 chars)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-borderc-light bg-canvas-light py-2 pl-3 pr-9 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <button
                type="button"
                onClick={() => setShowPass((p) => !p)}
                aria-label={showPass ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500"
              >
                {showPass ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              </button>
            </div>

            <select
              value={roleSlug}
              onChange={(e) => setRoleSlug(e.target.value as RoleSlug)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            >
              <option value="student">Hostel Student</option>
              <option value="hostel_manager">Hostel Manager</option>
              <option value="sports_staff">Sports Staff</option>
              <option value="admin">Administrator</option>
            </select>

            {roleSlug === 'student' ? (
              <>
                <input
                  required
                  placeholder="Student ID (e.g. STU-2026-120)"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 font-mono text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                />
                <select
                  value={roomId}
                  onChange={(e) => setRoomId(e.target.value)}
                  className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                >
                  <option value="">Assign Vacant Room (Optional)</option>
                  {rooms.map((rm) => (
                    <option key={rm.id} value={rm.id}>
                      {rm.room_number} ({rm.room_type} · {rm.available_beds} vacant)
                    </option>
                  ))}
                </select>
              </>
            ) : (
              <input
                placeholder="Staff ID (e.g. HM-109)"
                value={staffId}
                onChange={(e) => setStaffId(e.target.value)}
                className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 font-mono text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
            )}

            <div className="sm:col-span-3">
              <button
                type="submit"
                className="rounded-lg bg-pine-700 px-4 py-2 text-xs font-semibold text-white hover:bg-pine-800"
              >
                Create User
              </button>
            </div>
          </form>
        </section>

        {loading ? (
          <SkeletonTable rows={6} />
        ) : (
          <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Directory ({users.length} users)</h2>
              {updatedAt && (
                <span className="text-[11px] text-zinc-500">
                  Last updated {formatDateTime(updatedAt)}
                </span>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-borderc-light text-zinc-500 dark:border-borderc-dark">
                    <th className="pb-2 font-semibold">User</th>
                    <th className="pb-2 font-semibold">Role</th>
                    <th className="pb-2 font-semibold">ID / Room</th>
                    <th className="pb-2 font-semibold">Access</th>
                    <th className="no-print pb-2 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
                  {users.map((u) => (
                    <tr key={u.id}>
                      <td className="py-3 pr-2">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">{u.name}</p>
                        <p className="text-[11px] text-zinc-500">{u.email}</p>
                      </td>
                      <td className="py-3 pr-2">{u.role?.name}</td>
                      <td className="py-3 pr-2 font-mono text-[11px]">
                        {u.student_id ?? u.staff_id ?? 'N/A'}
                        {u.room ? ` · ${u.room.room_number}` : ''}
                      </td>
                      <td className="py-3 pr-2">
                        <StatusBadge value={u.is_active ? 'AVAILABLE' : 'MAINTENANCE'} />
                      </td>
                      <td className="no-print py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(u)}
                          className="rounded-md border border-borderc-light bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
                        >
                          {u.is_active ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
