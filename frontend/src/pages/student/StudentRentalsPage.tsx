import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { EquipmentRental, SportsEquipment } from '../../types';
import { AppShell } from '../../components/layout/AppShell';
import { ConfirmModal } from '../../components/ui/ConfirmModal';
import { CopyButton } from '../../components/ui/CopyButton';
import { FormAlert } from '../../components/ui/FormAlert';
import { SkeletonTable } from '../../components/ui/Skeleton';
import { StatusBadge } from '../../components/ui/StatusBadge';

export function StudentRentalsPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [equipment, setEquipment] = useState<SportsEquipment[]>([]);
  const [rentals, setRentals] = useState<EquipmentRental[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);

  const [equipmentId, setEquipmentId] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [rentalDate, setRentalDate] = useState(today);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<EquipmentRental | null>(null);

  const [alert, setAlert] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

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
      if (!equipmentId && eqRes.equipment.length > 0) {
        setEquipmentId(String(eqRes.equipment[0].id));
      }
    } finally {
      setLoading(false);
    }
  }, [equipmentId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleRequestRental = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string; rental: EquipmentRental }>('/rentals', {
        method: 'POST',
        body: JSON.stringify({
          equipment_id: Number(equipmentId),
          quantity,
          rental_date: rentalDate,
          notes: notes.trim() || undefined,
        }),
      });
      setAlert({
        type: 'success',
        title: `Requested ${res.rental.rental_code}`,
        message: res.message,
      });
      setNotes('');
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Rental request failed',
        message: err instanceof ApiError ? err.message : 'Unable to submit rental request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelRental = async () => {
    if (!cancelTarget) return;
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>(`/rentals/${cancelTarget.id}/cancel`, {
        method: 'POST',
      });
      setAlert({ type: 'success', title: 'Rental cancelled', message: res.message });
      setCancelTarget(null);
      await loadData();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Unable to cancel',
        message: err instanceof ApiError ? err.message : 'Unable to cancel rental.',
      });
      setCancelTarget(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Sports Equipment Rentals"
      subtitle="Borrow sports gear and track approval, issue, and return status"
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

        <section className="rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
          <h2 className="text-base font-bold text-zinc-900 dark:text-white">
            Request Equipment Rental
          </h2>
          <form onSubmit={handleRequestRental} className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase text-zinc-500">
                Equipment Item
              </label>
              <select
                value={equipmentId}
                onChange={(e) => setEquipmentId(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              >
                {equipment.map((eq) => (
                  <option key={eq.id} value={eq.id} disabled={eq.available_quantity === 0}>
                    {eq.name} ({eq.available_quantity} available)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">
                Quantity
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-500">Date</label>
              <input
                type="date"
                min={today}
                value={rentalDate}
                onChange={(e) => setRentalDate(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="md:col-span-3">
              <label className="block text-xs font-semibold uppercase text-zinc-500">Notes</label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Match or practice reference..."
                className="mt-1.5 w-full rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-sm dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-pine-700 px-4 py-2 text-sm font-semibold text-white hover:bg-pine-800 disabled:opacity-60"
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
          <section className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
                My Equipment Rentals ({rentals.length})
              </h2>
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
                    <th className="pb-2 font-semibold">Rental ID</th>
                    <th className="pb-2 font-semibold">Equipment</th>
                    <th className="pb-2 font-semibold">Qty</th>
                    <th className="pb-2 font-semibold">Date &amp; Due</th>
                    <th className="pb-2 font-semibold">Status</th>
                    <th className="no-print pb-2 font-semibold text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
                  {rentals.map((rnt) => (
                    <tr key={rnt.id}>
                      <td className="py-3 pr-2 font-mono">
                        <div className="flex items-center gap-1.5">
                          <span>{rnt.rental_code}</span>
                          <CopyButton value={rnt.rental_code} compact />
                        </div>
                      </td>
                      <td className="py-3 pr-2">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                          {rnt.equipment?.name}
                        </p>
                        <p className="text-[11px] text-zinc-500">{rnt.equipment?.sport_type}</p>
                      </td>
                      <td className="py-3 pr-2 font-mono tabular-nums">{rnt.quantity}</td>
                      <td className="py-3 pr-2 font-mono text-[11px] tabular-nums">
                        {rnt.rental_date} (Due {formatDateTime(rnt.due_at)})
                      </td>
                      <td className="py-3 pr-2">
                        <StatusBadge value={rnt.status} />
                      </td>
                      <td className="no-print py-3 text-right">
                        {rnt.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(rnt)}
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
        )}
      </div>

      <ConfirmModal
        open={cancelTarget !== null}
        title={`Cancel Rental ${cancelTarget?.rental_code}?`}
        description="This removes your pending equipment request."
        tone="danger"
        confirmLabel="Cancel Rental"
        loading={submitting}
        onConfirm={handleCancelRental}
        onClose={() => setCancelTarget(null)}
      />
    </AppShell>
  );
}
