import React, { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ChevronDown, ChevronUp, Loader2, Moon, Printer, Search, Sun } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { apiRequest, ApiError } from '../lib/api';
import type { FaqRequest } from '../types';
import { AppShell } from '../components/layout/AppShell';
import { CookieBanner } from '../components/ui/CookieBanner';
import { CopyButton } from '../components/ui/CopyButton';
import { FloatingSupport } from '../components/ui/FloatingSupport';
import { FormAlert } from '../components/ui/FormAlert';

interface FaqItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

const STATIC_FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-attendance-qr',
    category: 'Attendance QR',
    question: 'How does the personal Attendance QR pass work?',
    answer:
      'Each student has a personal Attendance QR pass on their dashboard. Hostel managers verify the QR token to mark daily attendance and update present/absent counts across Towers T1 through T5.',
  },
  {
    id: 'faq-towers-rooms',
    category: 'Towers & Rooms',
    question: 'How are the hostel towers and rooms organized?',
    answer:
      'There are 5 towers (T1, T2, T3, T4, and T5), each with 500 rooms and a capacity of 3 persons per room across AC and Non-AC categories.',
  },
  {
    id: 'faq-cleaning',
    category: 'Room Cleaning & Service',
    question: 'How are room cleaning and maintenance requests approved?',
    answer:
      'Students submit Cleaning or Room Service requests from their portal. The Hostel Manager tracks rooms flagged for cleaning or maintenance and approves completion once housekeeping finishes.',
  },
  {
    id: 'faq-court-conflict',
    category: 'Sports Bookings',
    question: 'How does the system prevent double-booked sports courts?',
    answer:
      'Before saving or approving a booking using a Student ID, the backend checks overlapping time ranges on the same court and date inside a database transaction.',
  },
  {
    id: 'faq-rentals',
    category: 'Equipment Rentals',
    question: 'How is sports equipment rented using Student ID?',
    answer:
      'Students submit rental requests linked to their Student ID. Available stock decreases when Sports Staff issue the gear and restores when returned.',
  },
];

function FaqContent() {
  const { user } = useAuth();
  const [openId, setOpenId] = useState<string | null>('faq-attendance-qr');
  const [filter, setFilter] = useState('');
  const [publishedFaqs, setPublishedFaqs] = useState<FaqRequest[]>([]);

  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [category, setCategory] = useState('Hostel Towers');
  const [question, setQuestion] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [alert, setAlert] = useState<{ type: 'success' | 'error'; title: string; message: string } | null>(null);

  const loadPublished = useCallback(async () => {
    try {
      const res = await apiRequest<{ requests: FaqRequest[] }>('/faq-requests');
      setPublishedFaqs(res.requests.filter((r) => r.status === 'PUBLISHED' || r.status === 'ANSWERED'));
    } catch {
      // Ignore if offline
    }
  }, []);

  useEffect(() => {
    void loadPublished();
  }, [loadPublished]);

  const combinedFaqs: FaqItem[] = [
    ...STATIC_FAQ_ITEMS,
    ...publishedFaqs.map((r) => ({
      id: `pub-${r.id}`,
      category: r.category,
      question: r.question,
      answer: r.admin_answer || 'Pending admin response.',
    })),
  ];

  const filtered = combinedFaqs.filter(
    (item) =>
      item.question.toLowerCase().includes(filter.toLowerCase()) ||
      item.answer.toLowerCase().includes(filter.toLowerCase()) ||
      item.category.toLowerCase().includes(filter.toLowerCase())
  );

  const handleFaqSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlert(null);
    if (question.trim().length < 8) {
      setAlert({
        type: 'error',
        title: 'Question too short',
        message: 'Enter at least 8 characters describing your question.',
      });
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiRequest<{ message: string }>('/faq-requests', {
        method: 'POST',
        body: JSON.stringify({
          requester_name: user ? user.name : name,
          requester_email: user ? user.email : email,
          category,
          question: question.trim(),
        }),
      });
      setAlert({ type: 'success', title: 'FAQ Request Sent', message: res.message });
      setQuestion('');
      await loadPublished();
    } catch (err) {
      setAlert({
        type: 'error',
        title: 'Submission failed',
        message: err instanceof ApiError ? err.message : 'Unable to submit FAQ request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="print-card rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-bold text-zinc-900 dark:text-white">
              Campus &amp; Hostel Operations FAQ
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Guidance on Attendance QR, Towers T1 to T5, cleaning approvals, court bookings, and
              equipment rentals.
            </p>
          </div>
          <div className="relative w-full sm:w-72 no-print">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter FAQ topics..."
              aria-label="Filter FAQ topics"
              className="w-full rounded-lg border border-borderc-light bg-canvas-light py-2 pl-9 pr-3 text-sm focus:border-pine-600 focus:outline-none focus:ring-2 focus:ring-pine-600/20 dark:border-borderc-dark dark:bg-canvas-dark"
            />
          </div>
        </div>

        <div className="mt-6 divide-y divide-borderc-light border-t border-borderc-light dark:divide-borderc-dark dark:border-borderc-dark">
          {filtered.length === 0 ? (
            <p className="py-6 text-sm text-zinc-500">No FAQ entries match that search filter.</p>
          ) : (
            filtered.map((item) => {
              const expanded = openId === item.id;
              return (
                <div key={item.id} className="py-3">
                  <button
                    type="button"
                    aria-expanded={expanded}
                    aria-controls={`${item.id}-panel`}
                    onClick={() => setOpenId(expanded ? null : item.id)}
                    className="flex w-full items-center justify-between gap-4 py-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
                  >
                    <div>
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-pine-700 dark:text-orchid-300">
                        {item.category}
                      </span>
                      <p className="mt-0.5 text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {item.question}
                      </p>
                    </div>
                    {expanded ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-zinc-500" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" />
                    )}
                  </button>
                  {expanded && (
                    <div
                      id={`${item.id}-panel`}
                      className="pb-2 pt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300"
                    >
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Submit FAQ Request Form */}
      <section className="no-print rounded-xl border border-borderc-light bg-surface-light p-6 dark:border-borderc-dark dark:bg-surface-dark">
        <h3 className="text-base font-bold text-zinc-900 dark:text-white">
          Submit a Question (FAQ Request)
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          Questions submitted here appear in the Admin FAQ Requests queue for response and
          publication.
        </p>

        {alert && (
          <div className="mt-4">
            <FormAlert
              type={alert.type}
              title={alert.title}
              message={alert.message}
              onDismiss={() => setAlert(null)}
            />
          </div>
        )}

        <form onSubmit={handleFaqSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {!user && (
            <>
              <input
                required
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
              <input
                required
                type="email"
                placeholder="Your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
              />
            </>
          )}

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs dark:border-borderc-dark dark:bg-canvas-dark"
          >
            <option value="Hostel Towers">Hostel Towers</option>
            <option value="Attendance QR">Attendance QR</option>
            <option value="Room Change">Room Change</option>
            <option value="Cleaning & Service">Cleaning &amp; Service</option>
            <option value="Sports & Rentals">Sports &amp; Rentals</option>
          </select>

          <textarea
            required
            rows={2}
            placeholder="Write your question..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="rounded-lg border border-borderc-light bg-canvas-light px-3 py-2 text-xs sm:col-span-3 dark:border-borderc-dark dark:bg-canvas-dark"
          />

          <div className="sm:col-span-3">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-pine-700 px-4 py-2 text-xs font-semibold text-white hover:bg-pine-800 disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Submit FAQ Request</span>
            </button>
          </div>
        </form>
      </section>

      <div className="print-card grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { title: 'Hostel Manager Desk', detail: '+91 98200 22004', note: 'Towers T1-T5 & Cleaning' },
          { title: 'Sports Complex Desk', detail: '+91 98200 33008', note: '06:00 - 22:00 Daily' },
          { title: 'Operations Email', detail: 'admin@campusgrid.demo', note: 'Account & Access Inquiries' },
        ].map((contact) => (
          <div
            key={contact.title}
            className="rounded-xl border border-borderc-light bg-surface-light p-4 dark:border-borderc-dark dark:bg-surface-dark"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                {contact.title}
              </p>
              <CopyButton value={contact.detail} compact />
            </div>
            <p className="mt-1 font-mono text-xs text-pine-700 dark:text-orchid-300">
              {contact.detail}
            </p>
            <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{contact.note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HelpPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();

  if (user) {
    return (
      <AppShell title="Help & FAQ" subtitle="Operations guidance, FAQ submissions, and desk contacts">
        <FaqContent />
      </AppShell>
    );
  }

  return (
    <div className="min-h-screen bg-canvas-light text-zinc-900 dark:bg-canvas-dark dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-borderc-light bg-surface-light/95 backdrop-blur-sm dark:border-borderc-dark dark:bg-surface-dark/95">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link
            to="/login"
            className="inline-flex items-center gap-2 text-sm font-semibold text-pine-700 hover:underline dark:text-orchid-300"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Sign In</span>
          </Link>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              aria-label="Print FAQ"
              className="rounded-lg border border-borderc-light bg-white p-2 text-zinc-700 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
            >
              <Printer className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-borderc-light bg-white p-2 text-zinc-700 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <FaqContent />
      </main>
      <FloatingSupport />
      <CookieBanner />
    </div>
  );
}
