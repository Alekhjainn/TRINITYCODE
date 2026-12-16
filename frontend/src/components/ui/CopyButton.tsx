import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface CopyButtonProps {
  value: string;
  label?: string;
  compact?: boolean;
}

export function CopyButton({ value, label = 'Copy', compact = false }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? `Copied ${value}` : `${label} ${value}`}
      title={copied ? 'Copied' : label}
      className={`no-print inline-flex items-center gap-1.5 rounded-md border border-borderc-light bg-surface-light px-2 py-1 text-xs font-medium text-[#24132B] transition-colors hover:bg-pine-50 hover:text-pine-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600 focus-visible:ring-offset-1 dark:border-borderc-dark dark:bg-surface-dark dark:text-orchid-100 dark:hover:bg-pine-800/50 dark:hover:text-white ${
        compact ? 'px-1.5 py-0.5' : ''
      }`}
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3.5 w-3.5" />
          {!compact && <span>{label}</span>}
        </>
      )}
    </button>
  );
}
