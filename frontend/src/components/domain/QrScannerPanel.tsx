import React, { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, QrCode, ScanLine, Search, UserCheck, Users, UserX } from 'lucide-react';
import { apiRequest, ApiError, formatDateTime } from '../../lib/api';
import type { TowerAttendanceSummary } from '../../types';
import { FormAlert } from '../ui/FormAlert';
import { SkeletonCards, SkeletonTable } from '../ui/Skeleton';
import { StatusBadge } from '../ui/StatusBadge';

interface StudentPresenceRow {
  id: number;
  name: string;
  student_id: string;
  department?: string;
  tower: string;
  room_number: string;
  room_type?: string;
  present_today: boolean;
  event_code?: string | null;
  recorded_at?: string | null;
}

interface AttendanceSummaryResponse {
  date: string;
  counts: {
    total_students: number;
    present_today: number;
    absent_today: number;
  };
  tower_attendance: TowerAttendanceSummary[];
  students: StudentPresenceRow[];
  pagination: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  updated_at: string;
}

export function QrScannerPanel() {
  const [qrPayload, setQrPayload] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [scanResult, setScanResult] = useState<{
    type: 'success' | 'error';
    title: string;
    message: string;
  } | null>(null);

  const [summary, setSummary] = useState<AttendanceSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [towerFilter, setTowerFilter] = useState('ALL');
  const [presenceFilter, setPresenceFilter] = useState<'ALL' | 'PRESENT' | 'ABSENT'>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [page, setPage] = useState(1);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page), per_page: '30' });
      if (towerFilter !== 'ALL') params.set('tower', towerFilter);
      if (presenceFilter !== 'ALL') params.set('presence', presenceFilter);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await apiRequest<AttendanceSummaryResponse>(
        `/attendance-summary?${params.toString()}`
      );
      setSummary(res);
    } finally {
      setLoading(false);
    }
  }, [page, towerFilter, presenceFilter, searchTerm]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const handleScan = async (e: React.FormEvent) => {
    e.preventDefault();
    setScanResult(null);

    if (!qrPayload.trim()) {
      setScanResult({
        type: 'error',
        title: 'Attendance QR required',
        message: 'Scan or paste a student Attendance QR payload before verifying.',
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiRequest<{
        success: boolean;
        message: string;
      }>('/qr/scan', {
        method: 'POST',
        body: JSON.stringify({
          qr_payload: qrPayload.trim(),
        }),
      });

      setScanResult({
        type: 'success',
        title: 'Attendance Verified',
        message: res.message,
      });
      setQrPayload('');
      await loadSummary();
    } catch (err) {
      setScanResult({
        type: 'error',
        title: 'Verification failed',
        message: err instanceof ApiError ? err.message : 'Unable to verify Attendance QR.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {loading && !summary ? (
        <SkeletonCards count={3} />
      ) : (
        summary && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Total Students
                </p>
                <Users className="h-4 w-4 text-zinc-500" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums">
                {summary.counts.total_students.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-zinc-500">Across Towers T1 to T5</p>
            </div>

            <div className="print-card rounded-xl border border-emerald-200 bg-emerald-50/50 p-5 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
                  Students Present Today
                </p>
                <UserCheck className="h-4 w-4 text-emerald-700 dark:text-emerald-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-emerald-800 dark:text-emerald-300">
                {summary.counts.present_today.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-400">
                Checked in via Attendance QR ({summary.date})
              </p>
            </div>

            <div className="print-card rounded-xl border border-red-200 bg-red-50/50 p-5 dark:border-red-900/60 dark:bg-red-950/30">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-red-800 dark:text-red-300">
                  Students Absent Today
                </p>
                <UserX className="h-4 w-4 text-red-700 dark:text-red-400" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold tabular-nums text-red-800 dark:text-red-300">
                {summary.counts.absent_today.toLocaleString()}
              </p>
              <p className="mt-1 text-xs text-red-700 dark:text-red-400">
                Not checked in for {summary.date}
              </p>
            </div>
          </div>
        )
      )}

      {/* Minimal QR Verification Input */}
      <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
        <h2 className="text-base font-bold text-zinc-900 dark:text-white">
          Attendance QR Verification
        </h2>
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
          Scan or paste a student&apos;s personal Attendance QR payload to mark today&apos;s presence.
        </p>

        {scanResult && (
          <div className="mt-4">
            <FormAlert
              type={scanResult.type}
              title={scanResult.title}
              message={scanResult.message}
              onDismiss={() => setScanResult(null)}
            />
          </div>
        )}

        <form onSubmit={handleScan} className="mt-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <QrCode className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={qrPayload}
              onChange={(e) => setQrPayload(e.target.value)}
              placeholder="ATTENDANCE|STU-2026-103|..."
              aria-label="Attendance QR payload"
              className="w-full rounded-lg border border-borderc-light bg-canvas-light py-2.5 pl-9 pr-3 font-mono text-xs text-zinc-900 focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-600/20 dark:border-borderc-dark dark:bg-canvas-dark dark:text-zinc-100"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-pine-700 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ScanLine className="h-4 w-4" />
            )}
            <span>{submitting ? 'Verifying...' : 'Verify Present'}</span>
          </button>
        </form>
      </div>

      {/* Present / Absent Student Roster */}
      {!summary ? (
        <SkeletonTable rows={6} />
      ) : (
        <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-5 dark:border-borderc-dark dark:bg-surface-dark">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h3 className="text-sm font-bold text-zinc-900 dark:text-white">
                Student Attendance Status ({summary.pagination.total.toLocaleString()} matching)
              </h3>
              <p className="text-[11px] text-zinc-500">
                Page {summary.pagination.current_page} of {summary.pagination.last_page} · Last
                updated {formatDateTime(summary.updated_at)}
              </p>
            </div>

            <div className="no-print flex flex-wrap gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Name, ID, or room..."
                  className="w-44 rounded-lg border border-borderc-light bg-canvas-light py-1.5 pl-8 pr-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
                />
              </div>

              <select
                value={towerFilter}
                onChange={(e) => {
                  setTowerFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter by tower"
                className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-1.5 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <option value="ALL">All Towers (T1-T5)</option>
                {['T1', 'T2', 'T3', 'T4', 'T5'].map((t) => (
                  <option key={t} value={t}>
                    Tower {t}
                  </option>
                ))}
              </select>

              {(['ALL', 'PRESENT', 'ABSENT'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => {
                    setPresenceFilter(status);
                    setPage(1);
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    presenceFilter === status
                      ? 'border-pine-700 bg-pine-700 text-white'
                      : 'border-borderc-light bg-white text-zinc-700 hover:bg-zinc-50 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-300'
                  }`}
                >
                  {status === 'ALL' ? 'All' : status === 'PRESENT' ? 'Present' : 'Absent'}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-borderc-light text-zinc-500 dark:border-borderc-dark">
                  <th className="pb-2 font-semibold">Student</th>
                  <th className="pb-2 font-semibold">Student ID</th>
                  <th className="pb-2 font-semibold">Tower &amp; Room</th>
                  <th className="pb-2 font-semibold">Attendance</th>
                  <th className="pb-2 font-semibold">Checked In</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-borderc-light dark:divide-borderc-dark">
                {summary.students.map((st) => (
                  <tr key={st.id}>
                    <td className="py-2.5 pr-2 font-semibold text-zinc-900 dark:text-zinc-100">
                      {st.name}
                    </td>
                    <td className="py-2.5 pr-2 font-mono">{st.student_id}</td>
                    <td className="py-2.5 pr-2 font-mono">
                      {st.tower} · {st.room_number}
                    </td>
                    <td className="py-2.5 pr-2">
                      <StatusBadge value={st.present_today ? 'PRESENT' : 'ABSENT'} />
                    </td>
                    <td className="py-2.5 font-mono text-[11px] text-zinc-500 tabular-nums">
                      {st.recorded_at ? formatDateTime(st.recorded_at) : 'Not marked'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="no-print mt-4 flex items-center justify-between border-t border-borderc-light pt-3 dark:border-borderc-dark">
            <p className="text-xs text-zinc-500">
              Page {summary.pagination.current_page} of {summary.pagination.last_page}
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
                disabled={page >= summary.pagination.last_page}
                onClick={() => setPage((p) => p + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium disabled:opacity-40 dark:border-borderc-dark dark:bg-zinc-900"
              >
                <span>Next</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
