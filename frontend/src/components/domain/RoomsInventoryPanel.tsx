import React, { useCallback, useEffect, useState } from 'react';
import { Building2, ChevronLeft, ChevronRight, Plus, Search, Snowflake, Wind } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { Room, TowerRoomSummary } from '../../types';
import { FormAlert } from '../ui/FormAlert';
import { SkeletonCards, SkeletonTable } from '../ui/Skeleton';
import { StatusBadge } from '../ui/StatusBadge';

interface RoomsResponse {
  rooms: Room[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  summary: {
    total_rooms: number;
    total_beds: number;
    occupied: number;
    vacant: number;
    needs_cleaning: number;
    maintenance: number;
    ac: { rooms: number; total_beds: number; occupied: number; vacant: number };
    non_ac: { rooms: number; total_beds: number; occupied: number; vacant: number };
  };
  towers: TowerRoomSummary[];
  updated_at: string;
}

export function RoomsInventoryPanel() {
  const [data, setData] = useState<RoomsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [towerFilter, setTowerFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'AC' | 'NON_AC'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AVAILABLE' | 'NEEDS_CLEANING' | 'MAINTENANCE'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const [showAdd, setShowAdd] = useState(false);
  const [block, setBlock] = useState('T1');
  const [roomNumber, setRoomNumber] = useState('');
  const [floor, setFloor] = useState(1);
  const [roomType, setRoomType] = useState<'AC' | 'NON_AC'>('AC');
  const [capacity, setCapacity] = useState(3);
  const [monthlyFee, setMonthlyFee] = useState(6800);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const loadRooms = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '25' });
      if (towerFilter !== 'ALL') params.set('tower', towerFilter);
      if (typeFilter !== 'ALL') params.set('room_type', typeFilter);
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await apiRequest<RoomsResponse>(`/rooms?${params.toString()}`);
      setData(res);
    } finally {
      setLoading(false);
    }
  }, [page, towerFilter, typeFilter, statusFilter, searchTerm]);

  useEffect(() => {
    void loadRooms();
  }, [loadRooms]);

  const handleStatusChange = async (room: Room, nextStatus: Room['status']) => {
    try {
      const res = await apiRequest<{ message: string }>(`/rooms/${room.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      setAlert({ type: 'success', title: 'Room status updated', message: res.message });
      await loadRooms();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Update failed',
        message: err instanceof ApiError ? err.message : 'Unable to update room status.',
      });
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    try {
      const res = await apiRequest<{ message: string }>('/rooms', {
        method: 'POST',
        body: JSON.stringify({
          block,
          room_number: roomNumber,
          floor,
          room_type: roomType,
          capacity,
          monthly_fee: monthlyFee,
          amenities:
            roomType === 'AC'
              ? ['Split AC', '3 Study Desks', 'Wi-Fi 6']
              : ['Ceiling Fans', '3 Study Desks', 'Wi-Fi 6'],
        }),
      });
      setAlert({ type: 'success', title: 'Room created', message: res.message });
      setRoomNumber('');
      setShowAdd(false);
      await loadRooms();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Could not add room',
        message: err instanceof ApiError ? err.message : 'Verify room number is unique.',
      });
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <SkeletonCards count={5} />
        <SkeletonTable rows={6} />
      </div>
    );
  }

  if (!data) return null;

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

      {/* 5 Towers Summary Grid (T1..T5) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-zinc-900 dark:text-white">
            Towers T1 to T5 Vacancy &amp; Room Status ({data.summary.total_rooms.toLocaleString()} rooms · {data.summary.vacant.toLocaleString()} vacant beds)
          </h2>
          <span className="text-[11px] text-zinc-500">
            Last updated {formatDateTime(data.updated_at)}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {data.towers.map((t) => {
            const selected = towerFilter === t.tower;
            return (
              <button
                key={t.tower}
                type="button"
                onClick={() => {
                  setTowerFilter(selected ? 'ALL' : t.tower);
                  setPage(1);
                }}
                className={`print-card rounded-xl border p-4 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 ${
                  selected
                    ? 'border-pine-700 bg-pine-50 dark:border-orchid-400 dark:bg-pine-800/40'
                    : 'border-borderc-light bg-surface-light hover:border-orchid-300 dark:border-borderc-dark dark:bg-surface-dark dark:hover:border-orchid-400/50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-sm font-bold text-zinc-900 dark:text-white">
                    Tower {t.tower}
                  </span>
                  <span className="font-mono text-[11px] text-zinc-500">{t.total_rooms} rooms</span>
                </div>
                <p className="mt-2 font-mono text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {t.vacant.toLocaleString()} vacant
                </p>
                <p className="text-[11px] text-zinc-500">
                  {t.occupied} occupied · {t.total_beds.toLocaleString()} active beds
                </p>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[10px] font-medium">
                  <span className="rounded bg-sky-50 px-1.5 py-0.5 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300">
                    AC: {t.ac_rooms} ({t.ac_vacant} beds)
                  </span>
                  <span className="rounded bg-zinc-100 px-1.5 py-0.5 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                    Non-AC: {t.non_ac_rooms} ({t.non_ac_vacant} beds)
                  </span>
                </div>
                <p className="mt-1.5 text-[10px] text-amber-700 dark:text-amber-400">
                  Clean: {t.needs_cleaning} · Maint: {t.maintenance}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* AC vs Non-AC Summary */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Snowflake className="h-4 w-4 text-sky-600 dark:text-sky-400" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                AC Rooms Across All Towers
              </h3>
            </div>
            <StatusBadge value="AC" />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.ac.rooms.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Rooms</p>
            </div>
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.ac.total_beds.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Active Beds</p>
            </div>
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.ac.occupied.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Occupied</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/40">
              <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {data.summary.ac.vacant.toLocaleString()}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Vacant</p>
            </div>
          </div>
        </div>

        <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="h-4 w-4 text-zinc-600 dark:text-zinc-300" />
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                Non-AC Rooms Across All Towers
              </h3>
            </div>
            <StatusBadge value="NON_AC" />
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.non_ac.rooms.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Rooms</p>
            </div>
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.non_ac.total_beds.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Active Beds</p>
            </div>
            <div className="rounded-lg bg-canvas-light p-2 dark:bg-canvas-dark">
              <p className="font-mono text-base font-bold tabular-nums">
                {data.summary.non_ac.occupied.toLocaleString()}
              </p>
              <p className="text-[11px] text-zinc-500">Occupied</p>
            </div>
            <div className="rounded-lg bg-emerald-50 p-2 dark:bg-emerald-950/40">
              <p className="font-mono text-base font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                {data.summary.non_ac.vacant.toLocaleString()}
              </p>
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400">Vacant</p>
            </div>
          </div>
        </div>
      </div>

      {/* Room Directory */}
      <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
              Room Directory ({data.pagination.total.toLocaleString()} matching rooms)
            </h3>
            <p className="text-[11px] text-zinc-500">
              Showing page {data.pagination.current_page} of {data.pagination.last_page}
            </p>
          </div>

          <div className="no-print flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setPage(1);
                }}
                placeholder="Room no. (e.g. T1-498)"
                className="w-40 rounded-lg border border-borderc-light bg-canvas-light py-1.5 pl-8 pr-2 text-xs font-mono dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </div>

            <select
              value={towerFilter}
              onChange={(e) => {
                setTowerFilter(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by tower"
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            >
              <option value="ALL">All Towers</option>
              {['T1', 'T2', 'T3', 'T4', 'T5'].map((t) => (
                <option key={t} value={t}>
                  Tower {t}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as 'ALL' | 'AC' | 'NON_AC');
                setPage(1);
              }}
              aria-label="Filter by AC type"
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            >
              <option value="ALL">AC &amp; Non-AC</option>
              <option value="AC">AC Only</option>
              <option value="NON_AC">Non-AC Only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(
                  e.target.value as 'ALL' | 'AVAILABLE' | 'NEEDS_CLEANING' | 'MAINTENANCE'
                );
                setPage(1);
              }}
              aria-label="Filter by room status"
              className="rounded-lg border border-borderc-light bg-canvas-light px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
            >
              <option value="ALL">All Statuses</option>
              <option value="AVAILABLE">Available</option>
              <option value="NEEDS_CLEANING">Needs Cleaning</option>
              <option value="MAINTENANCE">Maintenance</option>
            </select>

            <button
              type="button"
              onClick={() => setShowAdd((prev) => !prev)}
              className="inline-flex items-center gap-1 rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Room</span>
            </button>
          </div>
        </div>

        {showAdd && (
          <form
            onSubmit={handleCreateRoom}
            className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-borderc-light bg-canvas-light p-4 sm:grid-cols-6 dark:border-borderc-dark dark:bg-canvas-dark"
          >
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500">Tower</label>
              <select
                value={block}
                onChange={(e) => setBlock(e.target.value)}
                className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-zinc-900"
              >
                {['T1', 'T2', 'T3', 'T4', 'T5'].map((t) => (
                  <option key={t} value={t}>
                    Tower {t}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500">Room No.</label>
              <input
                required
                placeholder="T1-501"
                value={roomNumber}
                onChange={(e) => setRoomNumber(e.target.value)}
                className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 font-mono text-xs dark:border-borderc-dark dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500">Type</label>
              <select
                value={roomType}
                onChange={(e) => setRoomType(e.target.value as 'AC' | 'NON_AC')}
                className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-zinc-900"
              >
                <option value="AC">AC</option>
                <option value="NON_AC">Non-AC</option>
              </select>
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500">Floor</label>
              <input
                type="number"
                min={1}
                max={20}
                value={floor}
                onChange={(e) => setFloor(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-semibold uppercase text-zinc-500">Beds</label>
              <input
                type="number"
                min={1}
                max={6}
                value={capacity}
                onChange={(e) => setCapacity(Number(e.target.value))}
                className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-zinc-900"
              />
            </div>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <label className="text-[11px] font-semibold uppercase text-zinc-500">Fee</label>
                <input
                  type="number"
                  min={1000}
                  value={monthlyFee}
                  onChange={(e) => setMonthlyFee(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-borderc-light bg-white px-2.5 py-1.5 text-xs dark:border-borderc-dark dark:bg-zinc-900"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
              >
                Save
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-borderc-light text-zinc-500 dark:border-borderc-dark">
                <th className="pb-2 font-semibold">Room</th>
                <th className="pb-2 font-semibold">Type</th>
                <th className="pb-2 font-semibold">Vacancy (3/room)</th>
                <th className="pb-2 font-semibold">Residents</th>
                <th className="pb-2 font-semibold">Condition</th>
                <th className="no-print pb-2 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
              {data.rooms.map((room) => (
                <tr key={room.id}>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-4 w-4 text-zinc-400" />
                      <div>
                        <p className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {room.room_number}
                        </p>
                        <p className="text-[11px] text-zinc-500">
                          Tower {room.block} · Floor {room.floor}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge value={room.room_type} />
                  </td>
                  <td className="py-3 pr-3 font-mono tabular-nums">
                    <span className="font-semibold">
                      {room.occupied_count}/{room.capacity}
                    </span>{' '}
                    <span className="text-zinc-500">({room.available_beds} vacant)</span>
                  </td>
                  <td className="py-3 pr-3">
                    {room.occupants && room.occupants.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {room.occupants.map((occ) => (
                          <span
                            key={occ.id}
                            className="inline-flex items-center rounded border border-borderc-light bg-canvas-light px-1.5 py-0.5 text-[11px] dark:border-borderc-dark dark:bg-canvas-dark"
                          >
                            {occ.name} ({occ.student_id})
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-zinc-400">Empty</span>
                    )}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge value={room.status} />
                  </td>
                  <td className="no-print py-3 text-right">
                    <div className="inline-flex flex-wrap justify-end gap-1.5">
                      {room.status === 'NEEDS_CLEANING' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(room, 'AVAILABLE')}
                          className="rounded-md bg-pine-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-pine-800"
                        >
                          Approve Clean
                        </button>
                      )}
                      {room.status === 'AVAILABLE' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(room, 'NEEDS_CLEANING')}
                            className="rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-300"
                          >
                            Flag Cleaning
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStatusChange(room, 'MAINTENANCE')}
                            className="rounded-md border border-borderc-light bg-white px-2 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-300"
                          >
                            Maintenance
                          </button>
                        </>
                      )}
                      {room.status === 'MAINTENANCE' && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(room, 'AVAILABLE')}
                          className="rounded-md bg-emerald-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-800"
                        >
                          Mark Repaired
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="no-print mt-4 flex items-center justify-between border-t border-borderc-light pt-3 dark:border-borderc-dark">
          <p className="text-xs text-zinc-500">
            Page {data.pagination.current_page} of {data.pagination.last_page}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex items-center gap-1 rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-borderc-dark dark:bg-zinc-900"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              <span>Previous</span>
            </button>
            <button
              type="button"
              disabled={page >= data.pagination.last_page}
              onClick={() => setPage((p) => p + 1)}
              className="inline-flex items-center gap-1 rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-borderc-dark dark:bg-zinc-900"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
