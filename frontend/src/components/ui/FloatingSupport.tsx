import { useState } from 'react';
import { HelpCircle, LifeBuoy, Phone, Mail, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CopyButton } from './CopyButton';

interface SupportChannel {
  title: string;
  contact: string;
  hours: string;
  type: 'phone' | 'email';
}

const PORTAL_SUPPORT: Record<string, { heading: string; channels: SupportChannel[] }> = {
  student: {
    heading: 'Student Hostel & Sports Desk',
    channels: [
      { title: 'Hostel Manager Duty Desk', contact: '+91 98200 22004', hours: '24/7 Hostel Operations', type: 'phone' },
      { title: 'Housekeeping & Maintenance', contact: 'hostel-desk@campusgrid.demo', hours: '07:00 - 21:00', type: 'email' },
      { title: 'Sports Complex Reception', contact: '+91 98200 33008', hours: '06:00 - 22:00', type: 'phone' },
    ],
  },
  hostel_manager: {
    heading: 'Hostel Operations Escalation',
    channels: [
      { title: 'Campus Facility Control', contact: '+91 98200 11001', hours: '24/7 Operations', type: 'phone' },
      { title: 'Admin Systems Support', contact: 'admin@campusgrid.demo', hours: '08:00 - 20:00', type: 'email' },
    ],
  },
  sports_staff: {
    heading: 'Athletics & Grounds Support',
    channels: [
      { title: 'Grounds Maintenance Lead', contact: '+91 98200 33019', hours: '06:00 - 21:00', type: 'phone' },
      { title: 'Campus Operations Office', contact: 'admin@campusgrid.demo', hours: '08:00 - 20:00', type: 'email' },
    ],
  },
  admin: {
    heading: 'System & Campus Emergency Desk',
    channels: [
      { title: 'Main Security Control Room', contact: '+91 98200 10100', hours: '24/7 Dispatch', type: 'phone' },
      { title: 'IT Infrastructure Desk', contact: 'it-ops@campusgrid.demo', hours: '24/7 On-Call', type: 'email' },
    ],
  },
  guest: {
    heading: 'Campus Portal Access Help',
    channels: [
      { title: 'Campus IT Helpdesk', contact: 'helpdesk@campusgrid.demo', hours: '08:00 - 20:00', type: 'email' },
      { title: 'Admissions & Hostel Office', contact: '+91 98200 11001', hours: '09:00 - 18:00', type: 'phone' },
    ],
  },
};

export function FloatingSupport() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);

  const key = user?.role ?? 'guest';
  const support = PORTAL_SUPPORT[key] ?? PORTAL_SUPPORT.guest;

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      {open && (
        <div
          role="dialog"
          aria-label="Portal support contacts"
          className="mb-3 w-80 rounded-xl border border-borderc-light bg-surface-light p-4 shadow-xl dark:border-borderc-dark dark:bg-surface-dark"
        >
          <div className="flex items-center justify-between border-b border-borderc-light pb-2.5 dark:border-borderc-dark">
            <div className="flex items-center gap-2">
              <LifeBuoy className="h-4 w-4 text-pine-700 dark:text-orchid-300" />
              <h3 className="text-sm font-semibold text-[#24132B] dark:text-orchid-50">
                {support.heading}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support panel"
              className="rounded-md p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:hover:bg-zinc-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            {support.channels.map((ch) => (
              <div
                key={ch.title}
                className="rounded-lg border border-borderc-light bg-canvas-light p-2.5 dark:border-borderc-dark dark:bg-canvas-dark"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {ch.title}
                  </span>
                  <CopyButton value={ch.contact} compact />
                </div>
                <div className="mt-1 flex items-center gap-1.5 font-mono text-xs text-[#24132B] dark:text-orchid-100">
                  {ch.type === 'phone' ? (
                    <Phone className="h-3 w-3 text-pine-600 dark:text-orchid-300" />
                  ) : (
                    <Mail className="h-3 w-3 text-pine-600 dark:text-orchid-300" />
                  )}
                  <span>{ch.contact}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">{ch.hours}</p>
              </div>
            ))}
          </div>

          <div className="mt-3 border-t border-borderc-light pt-2.5 dark:border-borderc-dark">
            <Link
              to="/help"
              onClick={() => setOpen(false)}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <HelpCircle className="h-3.5 w-3.5" />
              <span>Open Help &amp; FAQ</span>
            </Link>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Toggle portal support contact"
        className="inline-flex items-center gap-2 rounded-full bg-pine-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg transition-colors hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 focus-visible:ring-offset-2"
      >
        <LifeBuoy className="h-4 w-4" />
        <span>Support</span>
      </button>
    </div>
  );
}
