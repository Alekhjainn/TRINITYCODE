import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Dumbbell, Package, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Court, CourtBooking, EquipmentRental, SportsEquipment } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyButton } from '../../components/ui/CopyButton';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonCards, SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function SportsOverviewPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<{
    activeCourts: number;
    pendingBookings: number;
    approvedBookings: number;
    activeRentals: number;
    updatedAt: string;
  } | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [courtsRes, bookingsRes, rentalsRes] = await Promise.all([
          apiRequest<{ courts: Court[]; updated_at: string }>('/courts'),
          apiRequest<{ bookings: CourtBooking[] }>('/bookings'),
          apiRequest<{ rentals: EquipmentRental[] }>('/rentals'),
        ]);
        setStats({
          activeCourts: courtsRes.courts.filter((c) => c.is_active).length,
          pendingBookings: bookingsRes.bookings.filter((b) => b.status === 'PENDING').length,
          approvedBookings: bookingsRes.bookings.filter((b) => b.status === 'APPROVED').length,
          activeRentals: rentalsRes.rentals.filter((r) =>
            ['PENDING', 'APPROVED', 'ISSUED'].includes(r.status)
          ).length,
          updatedAt: courtsRes.updated_at,
        });
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  return (
    <AppShell
      title="Sports Department Portal"
      subtitle="Court operating hours, conflict-free bookings, and equipment inventory"
    >
      {loading || !stats ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <span className="text-[11px] text-zinc-500">
              Last updated {formatDateTime(stats.updatedAt)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Link
              to="/sports/courts"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">Active Courts</p>
                <CalendarClock className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.activeCourts}</p>
              <p className="mt-1 text-xs text-zinc-500">Manage schedules &amp; hours</p>
            </Link>

            <Link
              to="/sports/bookings"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">Pending Bookings</p>
                <Dumbbell className="h-4 w-4 text-amber-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.pendingBookings}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Awaiting staff confirmation</p>
            </Link>

            <Link
              to="/sports/bookings"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">Approved Slots</p>
                <Dumbbell className="h-4 w-4 text-emerald-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {stats.approvedBookings}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Scheduled court sessions</p>
            </Link>

            <Link
              to="/sports/equipment"
              className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 hover:border-pine-600 dark:border-borderc-dark dark:bg-surface-dark"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase text-zinc-500">Active Rentals</p>
                <Package className="h-4 w-4 text-sky-700" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">{stats.activeRentals}</p>
              <p className="mt-1 text-xs text-zinc-500">Issue &amp; return gear</p>
            </Link>
          </div>
        </div>
      )}
    </AppShell>
  );
}

export function SportsCourtsPage() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const [showAdd, setShowAdd] = useState(false);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [sportType, setSportType] = useState('Badminton');
  const [location, setLocation] = useState('Sports Complex');
  const [openTime, setOpenTime] = useState('06:00');
  const [closeTime, setCloseTime] = useState('22:00');

  const loadCourts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiRequest<{ courts: Court[]; updated_at: string }>('/courts');
      setCourts(res.courts);
      setUpdatedAt(res.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourts();
  }, [loadCourts]);

  const handleToggleActive = async (court: Court) => {
    try {
      const res = await apiRequest<{ message: string }>(`/courts/${court.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: !court.is_active }),
      });
      setAlert({ type: 'success', title: 'Court updated', message: res.message });
      await loadCourts();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Update failed',
        message: err instanceof ApiError ? err.message : 'Unable to update court.',
      });
    }
  };

  const handleHoursSave = async (court: Court, newOpen: string, newClose: string) => {
    try {
      const res = await apiRequest<{ message: string }>(`/courts/${court.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ open_time: newOpen, close_time: newClose }),
      });
      setAlert({ type: 'success', title: 'Hours updated', message: res.message });
      await loadCourts();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Invalid hours',
        message: err instanceof ApiError ? err.message : 'Unable to save hours.',
      });
    }
  };

  const handleAddCourt = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/courts', {
        method: 'POST',
        body: JSON.stringify({
          code,
          name,
          sport_type: sportType,
          location,
          open_time: openTime,
          close_time: closeTime,
          slot_duration_minutes: 60,
        }),
      });
      setAlert({ type: 'success', title: 'Court added', message: res.message });
      setCode('');
      setName('');
      setShowAdd(false);
      await loadCourts();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Creation failed',
        message: err instanceof ApiError ? err.message : 'Check court fields.',
      });
    }
  };

  return (
    <AppShell title="Court Schedules" subtitle="Configure court operating hours and availability">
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
          {updatedAt && (
            <span className="text-[11px] text-zinc-500">
              Last updated {formatDateTime(updatedAt)}
            </span>
          )}
          <button
            type="button"
            onClick={() => setShowAdd((p) => !p)}
            className="no-print inline-flex items-center gap-1.5 rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Court</span>
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={handleAddCourt}
            className="grid grid-cols-1 gap-3 rounded-xl border border-borderc-light bg-surface-light p-4 sm:grid-cols-6 dark:border-borderc-dark dark:bg-surface-dark"
          >
            <input
              required
              placeholder="CRT-TT-01"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 font-mono text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              placeholder="Court Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs sm:col-span-2 dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              value={sportType}
              onChange={(e) => setSportType(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <div className="flex gap-1.5">
              <input
                type="time"
                value={openTime}
                onChange={(e) => setOpenTime(e.target.value)}
                className="w-full rounded-lg border border-borderc-light bg-canvas-light px-2 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <input
                type="time"
                value={closeTime}
                onChange={(e) => setCloseTime(e.target.value)}
                className="w-full rounded-lg border border-borderc-light bg-canvas-light px-2 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <button
                type="submit"
                className="rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
          </form>
        )}

        {loading ? (
          <SkeletonTable rows={4} />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {courts.map((court) => (
              <CourtScheduleCard
                key={court.id}
                court={court}
                onToggleActive={handleToggleActive}
                onSaveHours={handleHoursSave}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function CourtScheduleCard({
  court,
  onToggleActive,
  onSaveHours,
}: {
  court: Court;
  onToggleActive: (c: Court) => Promise<void>;
  onSaveHours: (c: Court, open: string, close: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(court.open_time);
  const [close, setClose] = useState(court.close_time);

  return (
    <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
      <div className="flex items-start justify-between gap-2">
        <div>
          <span className="font-mono text-[11px] text-zinc-500">{court.code}</span>
          <h3 className="text-sm font-bold text-zinc-900 dark:text-white">{court.name}</h3>
          <p className="text-xs text-zinc-500">
            {court.sport_type} · {court.location}
          </p>
        </div>
        <StatusBadge value={court.is_active ? 'AVAILABLE' : 'MAINTENANCE'} />
      </div>

      <div className="no-print mt-4 flex flex-wrap items-center gap-2">
        <input
          type="time"
          value={open}
          onChange={(e) => setOpen(e.target.value)}
          className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1 text-xs font-mono dark:border-borderc-dark dark:bg-canvas-dark"
        />
        <span className="text-xs text-zinc-500">to</span>
        <input
          type="time"
          value={close}
          onChange={(e) => setClose(e.target.value)}
          className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1 text-xs font-mono dark:border-borderc-dark dark:bg-canvas-dark"
        />
        <button
          type="button"
          onClick={() => onSaveHours(court, open, close)}
          className="rounded-lg bg-pine-700 px-3 py-1 text-xs font-semibold text-white hover:bg-pine-800"
        >
          Update Hours
        </button>
        <button
          type="button"
          onClick={() => onToggleActive(court)}
          className="ml-auto rounded-lg border border-borderc-light bg-white px-2.5 py-1 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
        >
          {court.is_active ? 'Set Maintenance' : 'Activate'}
        </button>
      </div>
    </div>
  );
}

export function SportsBookingsPage() {
  const [bookings, setBookings] = useState<CourtBooking[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const [courtFilter, setCourtFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [studentIdFilter, setStudentIdFilter] = useState('');
  const [pendingDecision, setPendingDecision] = useState<{
    booking: CourtBooking;
    status: 'APPROVED' | 'REJECTED' | 'COMPLETED';
  } | null>(null);
  const [processing, setProcessing] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (courtFilter) params.set('court_id', courtFilter);
      if (dateFilter) params.set('booking_date', dateFilter);
      if (studentIdFilter.trim()) params.set('student_id', studentIdFilter.trim());

      const [bkRes, ctRes] = await Promise.all([
        apiRequest<{ bookings: CourtBooking[]; updated_at: string }>(`/bookings?${params.toString()}`),
        apiRequest<{ courts: Court[] }>('/courts'),
      ]);
      setBookings(bkRes.bookings);
      setCourts(ctRes.courts);
      setUpdatedAt(bkRes.updated_at);
    } finally {
      setLoading(false);
    }
  }, [courtFilter, dateFilter, studentIdFilter]);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const executeDecision = async () => {
    if (!pendingDecision) return;
    setProcessing(true);
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>(
        `/bookings/${pendingDecision.booking.id}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status: pendingDecision.status }),
        }
      );
      setAlert({ type: 'success', title: 'Booking updated', message: res.message });
      setPendingDecision(null);
      await loadBookings();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Status update blocked',
        message: err instanceof ApiError ? err.message : 'Unable to update booking.',
      });
      setPendingDecision(null);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <AppShell
      title="Court Booking Queue"
      subtitle="Filter bookings by court, date, and student ID; approve or reject requests"
    >
      <div className="space-y-5">
        {alert && (
          <FormAlert
            type={alert.type}
            title={alert.title}
            message={alert.message}
            onDismiss={() => setAlert(null)}
          />
        )}

        <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-borderc-light bg-surface-light p-4 sm:grid-cols-4 dark:border-borderc-dark dark:bg-surface-dark">
          <select
            value={courtFilter}
            onChange={(e) => setCourtFilter(e.target.value)}
            aria-label="Filter by court"
            className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
          >
            <option value="">All Courts</option>
            {courts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
          />

          <input
            type="text"
            placeholder="Student ID (e.g. STU-2026-101)"
            value={studentIdFilter}
            onChange={(e) => setStudentIdFilter(e.target.value)}
            aria-label="Filter by student ID"
            className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 font-mono text-xs dark:border-borderc-dark dark:bg-canvas-dark"
          />

          <button
            type="button"
            onClick={() => {
              setCourtFilter('');
              setDateFilter('');
              setStudentIdFilter('');
            }}
            className="rounded-lg border border-borderc-light bg-white px-3 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
          >
            Clear Filters
          </button>
        </div>

        {loading ? (
          <SkeletonTable rows={5} />
        ) : (
          <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Bookings ({bookings.length})</h2>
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
                    <th className="pb-2 font-semibold">Code</th>
                    <th className="pb-2 font-semibold">Court</th>
                    <th className="pb-2 font-semibold">Student</th>
                    <th className="pb-2 font-semibold">Date &amp; Slot</th>
                    <th className="pb-2 font-semibold">Status</th>
                    <th className="no-print pb-2 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
                  {bookings.map((bk) => (
                    <tr key={bk.id}>
                      <td className="py-3 pr-2 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span>{bk.booking_code}</span>
                          <CopyButton value={bk.booking_code} compact />
                        </div>
                      </td>
                      <td className="py-3 pr-2 font-semibold">{bk.court?.name}</td>
                      <td className="py-3 pr-2">
                        <p className="font-semibold">{bk.student?.name}</p>
                        <p className="font-mono text-[11px] text-zinc-500">
                          {bk.student_id_snapshot}
                        </p>
                      </td>
                      <td className="py-3 pr-2 font-mono tabular-nums">
                        {bk.booking_date} · {bk.start_time}-{bk.end_time}
                      </td>
                      <td className="py-3 pr-2">
                        <StatusBadge value={bk.status} />
                      </td>
                      <td className="no-print py-3 text-right">
                        <div className="inline-flex gap-1.5">
                          {bk.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDecision({ booking: bk, status: 'APPROVED' })
                                }
                                className="rounded-md bg-pine-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-pine-800"
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingDecision({ booking: bk, status: 'REJECTED' })
                                }
                                className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {bk.status === 'APPROVED' && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingDecision({ booking: bk, status: 'COMPLETED' })
                              }
                              className="rounded-md border border-borderc-light bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
                            >
                              Mark Complete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        open={pendingDecision !== null}
        title={`${pendingDecision?.status === 'APPROVED' ? 'Approve' : pendingDecision?.status === 'REJECTED' ? 'Reject' : 'Complete'} ${pendingDecision?.booking.booking_code}?`}
        description={`Court ${pendingDecision?.booking.court?.name} on ${pendingDecision?.booking.booking_date} (${pendingDecision?.booking.start_time}-${pendingDecision?.booking.end_time}).`}
        tone={pendingDecision?.status === 'REJECTED' ? 'danger' : 'primary'}
        confirmLabel="Confirm"
        loading={processing}
        onConfirm={executeDecision}
        onClose={() => setPendingDecision(null)}
      />
    </AppShell>
  );
}

export function SportsEquipmentPage() {
  const [equipment, setEquipment] = useState<SportsEquipment[]>([]);
  const [rentals, setRentals] = useState<EquipmentRental[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const [eqCode, setEqCode] = useState('');
  const [eqName, setEqName] = useState('');
  const [eqSport, setEqSport] = useState('Badminton');
  const [eqQty, setEqQty] = useState(5);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [eqRes, rntRes] = await Promise.all([
        apiRequest<{ equipment: SportsEquipment[]; updated_at: string }>('/equipment'),
        apiRequest<{ rentals: EquipmentRental[] }>('/rentals'),
      ]);
      setEquipment(eqRes.equipment);
      setRentals(rntRes.rentals);
      setUpdatedAt(eqRes.updated_at);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiRequest<{ message: string }>('/equipment', {
        method: 'POST',
        body: JSON.stringify({
          code: eqCode,
          name: eqName,
          sport_type: eqSport,
          total_quantity: eqQty,
        }),
      });
      setAlert({ type: 'success', title: 'Inventory updated', message: res.message });
      setEqCode('');
      setEqName('');
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Add failed',
        message: err instanceof ApiError ? err.message : 'Unable to add equipment.',
      });
    }
  };

  const handleRentalAction = async (
    rental: EquipmentRental,
    status: 'APPROVED' | 'ISSUED' | 'RETURNED' | 'REJECTED'
  ) => {
    try {
      const res = await apiRequest<{ message: string }>(`/rentals/${rental.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setAlert({ type: 'success', title: 'Rental updated', message: res.message });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Action failed',
        message: err instanceof ApiError ? err.message : 'Unable to update rental.',
      });
    }
  };

  return (
    <AppShell
      title="Equipment & Rentals"
      subtitle="Manage rental equipment stock and process student rental requests"
    >
      <div className="space-y-6">
        {alert && (
          <FormAlert
            type={alert.type}
            title={alert.title}
            message={alert.message}
            onDismiss={() => setAlert(null)}
          />
        )}

        <section className="rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
            Add Rentable Equipment
          </h2>
          <form onSubmit={handleAddEquipment} className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-5">
            <input
              required
              placeholder="EQ-FB-01"
              value={eqCode}
              onChange={(e) => setEqCode(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 font-mono text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              placeholder="Item name"
              value={eqName}
              onChange={(e) => setEqName(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs sm:col-span-2 dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <input
              required
              value={eqSport}
              onChange={(e) => setEqSport(e.target.value)}
              className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            />
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                value={eqQty}
                onChange={(e) => setEqQty(Number(e.target.value))}
                className="w-20 rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <button
                type="submit"
                className="flex-1 rounded-lg bg-pine-700 px-3 py-2 text-xs font-semibold text-white hover:bg-pine-800"
              >
                Add
              </button>
            </div>
          </form>
        </section>

        {loading ? (
          <SkeletonTable rows={5} />
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold">Equipment Stock</h2>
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
                      <th className="pb-2 font-semibold">Item</th>
                      <th className="pb-2 font-semibold">Sport</th>
                      <th className="pb-2 font-semibold">Available</th>
                      <th className="pb-2 font-semibold">Condition</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
                    {equipment.map((eq) => (
                      <tr key={eq.id}>
                        <td className="py-2.5 pr-2">
                          <p className="font-semibold">{eq.name}</p>
                          <p className="font-mono text-[11px] text-zinc-500">{eq.code}</p>
                        </td>
                        <td className="py-2.5 pr-2">{eq.sport_type}</td>
                        <td className="py-2.5 pr-2 font-mono tabular-nums">
                          {eq.available_quantity}/{eq.total_quantity}
                        </td>
                        <td className="py-2.5">
                          <StatusBadge value={eq.condition_status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
              <h2 className="text-sm font-bold">Rental Requests ({rentals.length})</h2>
              <div className="mt-4 space-y-3">
                {rentals.map((rnt) => (
                  <div
                    key={rnt.id}
                    className="rounded-lg border border-borderc-light bg-canvas-light p-3.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold">{rnt.rental_code}</span>
                        <CopyButton value={rnt.rental_code} compact />
                        <StatusBadge value={rnt.status} />
                      </div>
                      <span className="font-mono text-[11px] text-zinc-500">
                        Qty {rnt.quantity} · {rnt.rental_date}
                      </span>
                    </div>
                    <p className="mt-1.5 font-semibold text-zinc-900 dark:text-zinc-100">
                      {rnt.equipment?.name}
                    </p>
                    <p className="text-[11px] text-zinc-500">
                      Student: {rnt.student?.name} ({rnt.student?.student_id})
                    </p>

                    <div className="no-print mt-2.5 flex flex-wrap gap-1.5">
                      {rnt.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleRentalAction(rnt, 'ISSUED')}
                            className="rounded-md bg-pine-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-pine-800"
                          >
                            Approve &amp; Issue
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRentalAction(rnt, 'REJECTED')}
                            className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {['APPROVED', 'ISSUED'].includes(rnt.status) && (
                        <button
                          type="button"
                          onClick={() => handleRentalAction(rnt, 'RETURNED')}
                          className="rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          Mark Returned
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </AppShell>
  );
}
