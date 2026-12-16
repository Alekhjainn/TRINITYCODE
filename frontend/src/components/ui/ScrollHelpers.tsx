import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function ScrollHelpers() {
  const [progress, setProgress] = useState(0);
  const [showBackTop, setShowBackTop] = useState(false);

  useEffect(() => {
    const updateScroll = () => {
      const scrollTop = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docHeight > 20 ? Math.min(100, Math.round((scrollTop / docHeight) * 100)) : 0;
      setProgress(pct);
      setShowBackTop(scrollTop > 280);
    };

    updateScroll();
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('resize', updateScroll);
    return () => {
      window.removeEventListener('scroll', updateScroll);
      window.removeEventListener('resize', updateScroll);
    };
  }, []);

  return (
    <>
      {progress > 0 && (
        <div
          aria-hidden="true"
          className="no-print fixed left-0 right-0 top-0 z-50 h-0.5 bg-transparent"
        >
          <div
            className="h-full bg-pine-600 transition-[width] duration-150 dark:bg-orchid-400"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {showBackTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="no-print fixed bottom-20 right-5 z-40 inline-flex h-10 w-10 items-center justify-center rounded-full border border-borderc-light bg-surface-light text-[#24132B] shadow-md transition-all hover:border-pine-600 hover:text-pine-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 dark:border-borderc-dark dark:bg-surface-dark dark:text-orchid-100 dark:hover:border-orchid-300 dark:hover:text-orchid-300"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      )}
    </>
  );
}
