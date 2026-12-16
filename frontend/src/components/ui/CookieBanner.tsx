import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { getCookieConsent, setCookieConsent } from '../../lib/utm';

export function CookieBanner() {
  const [consent, setConsent] = useState(() => getCookieConsent());

  if (consent !== null) return null;

  const handleChoice = (choice: 'accepted' | 'rejected') => {
    setCookieConsent(choice);
    setConsent(choice);
  };

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="no-print fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-2xl rounded-xl border border-borderc-light bg-surface-light p-4 shadow-lg dark:border-borderc-dark dark:bg-surface-dark"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-pine-700 dark:text-orchid-300" />
          <div className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-300">
            <p className="font-semibold text-zinc-900 dark:text-zinc-100">
              Essential Session &amp; Campaign Preferences
            </p>
            <p className="mt-0.5">
              Essential storage keeps sign-in and theme choices active. Optional attribution cookies
              only store non-personal UTM campaign tags when accepted.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => handleChoice('rejected')}
            className="rounded-lg border border-borderc-light bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            Reject Optional
          </button>
          <button
            type="button"
            onClick={() => handleChoice('accepted')}
            className="rounded-lg bg-pine-700 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 focus-visible:ring-offset-1"
          >
            Accept All
          </button>
        </div>
      </div>
    </div>
  );
}
