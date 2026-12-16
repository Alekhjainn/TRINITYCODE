import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Loader2, MapPin } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Court, CourtBooking } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyButton } from '../../components/ui/CopyButton';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudentSportsPage() {
  const { user } = useAuth();
  const today = new Date().toISOString().slice(0, 10);

  const [bookingDate, setBookingDate] = useState(today);
  const [courts, setCourts] = useState<Court[]>([]);
  const [bookings, setBookings] = useState<CourtBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const [courtId, setCourtId] = useState('');
  const [startTime, setStartTime] = useState('18:00');
  const [endTime, setEndTime] = useState('19:00');
  const [purpose, setPurpose] = useState('Evening practice');
  const [submitting, setSubmitting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<CourtBooking | null>(null);

  const [alert, setAlert] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
    nextStep?: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [courtsRes, bookingsRes] = await Promise.all([
        apiRequest<{ courts: Court[]; updated_at: string }>(`/courts?date=${bookingDate}`),
        apiRequest<{ bookings: CourtBooking[] }>('/bookings'),
      ]);
      setCourts(courtsRes.courts);
      setBookings(bookingsRes.bookings);
      setUpdatedAt(courtsRes.updated_at);
      if (!courtId) {
        const firstActive = courtsRes.courts.find((c) => c.is_active);
        if (firstActive) setCourtId(String(firstActive.id));
      }
    } finally {
      setLoading(false);
    }
  }, [bookingDate, courtId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);

    if (!courtId) {
      setAlert({
        type: 'error',
        title: 'Court required',
        message: 'Select an active court before submitting.',
      });
      return;
    }

    if (endTime <= startTime) {
      setAlert({
        type: 'error',
        title: 'Invalid time range',
        message: 'End time must be later than start time.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; booking: CourtBooking }>('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          court_id: Number(courtId),
          student_id: user?.student_id,
          booking_date: bookingDate,
          start_time: startTime,
          end_time: endTime,
          purpose: purpose.trim(),
        }),
      });
      setAlert({
        type: 'success',
        title: `Booking Submitted (${res.booking.booking_code})`,
        message: res.message,
        nextStep: 'Sports staff will confirm the slot. Conflicting bookings are automatically blocked.',
      });
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Booking rejected',
        message: err instanceof ApiError ? err.message : 'Unable to submit booking.',
        nextStep: 'Pick a free time window outside the reserved slots shown below.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelBooking = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>(`/bookings/${cancelTarget.id}/cancel`, {
        method: 'POST',
      });
      setAlert({ type: 'success', title: 'Booking cancelled', message: res.message });
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Cancellation failed',
        message: err instanceof ApiError ? err.message : 'Unable to cancel booking.',
      });
      setCancelTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Court Bookings"
      subtitle="Check court schedules and submit conflict-free bookings with your student ID"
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

        {/* Booking Form */}
        <section className="rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            Book a Sports Court
          </h2>
          <form onSubmit={handleBook} className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="lg:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500">
                Court
              </label>
              <select
                value={courtId}
                onChange={(e) => setCourtId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                {courts.map((c) => (
                  <option key={c.id} value={c.id} disabled={!c.is_active}>
                    {c.name} ({c.open_time}-{c.close_time}){!c.is_active ? ' [Maintenance]' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">
                Student ID
              </label>
              <input
                type="text"
                readOnly
                value={user?.student_id ?? ''}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-zinc-100 px-3 py-2 font-mono text-sm text-zinc-600 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-400"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">Date</label>
              <input
                type="date"
                min={today}
                value={bookingDate}
                onChange={(e) => setBookingDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">Start</label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">End</label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-4">
              <label className="block text-xs font-semibold uppercase text-zinc-500">
                Session Purpose
              </label>
              <input
                type="text"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="flex items-end lg:col-span-2">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-pine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>Submit Court Booking</span>
              </button>
            </div>
          </form>
        </section>

        {/* Court Availability on Selected Date */}
        {loading ? (
          <SkeletonTable rows={4} />
        ) : (
          <>
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                  Court Schedule for {bookingDate}
                </h2>
                {updatedAt && (
                  <span className="text-[11px] text-zinc-500">
                    Last updated {formatDateTime(updatedAt)}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {courts.map((court) => (
                  <div
                    key={court.id}
                    className="print-card rounded-xl border border-borderc-light bg-surface-light p-4 dark:border-borderc-dark dark:bg-surface-dark"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-[11px] text-zinc-500">{court.code}</p>
                        <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                          {court.name}
                        </h3>
                      </div>
                      <StatusBadge value={court.is_active ? 'AVAILABLE' : 'MAINTENANCE'} />
                    </div>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-zinc-500">
                      <MapPin className="h-3.5 w-3.5" />
                      <span>{court.location}</span>
                    </p>
                    <p className="mt-1 flex items-center gap-1 font-mono text-xs text-zinc-600 dark:text-zinc-300">
                      <CalendarClock className="h-3.5 w-3.5" />
                      <span>
                        Hours: {court.open_time} - {court.close_time}
                      </span>
                    </p>

                    <div className="mt-3 border-t border-borderc-light pt-2.5 dark:border-borderc-dark">
                      <p className="text-[11px] font-semibold uppercase text-zinc-500">
                        Reserved Slots ({court.reserved_slots?.length ?? 0})
                      </p>
                      {court.reserved_slots && court.reserved_slots.length > 0 ? (
                        <div className="mt-1.5 flex flex-wrap gap-1.5">
                          {court.reserved_slots.map((slot, idx) => (
                            <span
                              key={idx}
                              className="rounded bg-amber-50 px-2 py-0.5 font-mono text-[11px] text-amber-800 dark:bg-amber-950/50 dark:text-amber-300"
                            >
                              {slot.start_time}-{slot.end_time} ({slot.status})
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                          All operating slots open on this date
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Student Bookings */}
            <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                My Court Bookings ({bookings.length})
              </h2>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-borderc-light text-zinc-500 dark:border-borderc-dark">
                      <th className="pb-2 font-semibold">Booking ID</th>
                      <th className="pb-2 font-semibold">Court</th>
                      <th className="pb-2 font-semibold">Date &amp; Time</th>
                      <th className="pb-2 font-semibold">Status</th>
                      <th className="no-print pb-2 font-semibold text-right">Action</th>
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
                        <td className="py-3 pr-2">
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                            {bk.court?.name}
                          </p>
                          <p className="text-[11px] text-zinc-500">{bk.purpose}</p>
                        </td>
                        <td className="py-3 pr-2 font-mono tabular-nums">
                          {bk.booking_date} · {bk.start_time}-{bk.end_time}
                        </td>
                        <td className="py-3 pr-2">
                          <StatusBadge value={bk.status} />
                        </td>
                        <td className="no-print py-3 text-right">
                          {['PENDING', 'APPROVED'].includes(bk.status) && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(bk)}
                              className="rounded-md border border-red-200 bg-red-50 px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>

      <ConfirmModal
        open={cancelTarget !== null}
        title={`Cancel Booking ${cancelTarget?.booking_code}?`}
        description={`This will release the ${cancelTarget?.start_time}-${cancelTarget?.end_time} slot on ${cancelTarget?.court?.name}.`}
        tone="danger"
        confirmLabel="Cancel Booking"
        loading={submitting}
        onConfirm={handleCancelBooking}
        onClose={() => setCancelTarget(null)}
      />
    </AppShell>
  );
}
