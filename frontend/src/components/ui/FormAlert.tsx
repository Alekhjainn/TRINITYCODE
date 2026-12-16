import { AlertCircle, CheckCircle2, X } from 'lucide-react';

interface FormAlertProps {
  type: 'success' | 'error';
  title: string;
  message: string;
  nextStep?: string;
  onDismiss?: () => void;
}

export function FormAlert({ type, title, message, nextStep, onDismiss }: FormAlertProps) {
  const isSuccess = type === 'success';

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      aria-live={isSuccess ? 'polite' : 'assertive'}
      className={`rounded-xl border p-4 ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50/80 text-emerald-950 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-100'
          : 'border-red-200 bg-red-50/90 text-red-950 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-100'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          {isSuccess ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700 dark:text-red-400" />
          )}
          <div className="space-y-1 text-sm">
            <p className="font-semibold">{title}</p>
            <p className="leading-relaxed opacity-90">{message}</p>
            {nextStep && (
              <p className="text-xs font-medium opacity-80">Next step: {nextStep}</p>
            )}
          </div>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss message"
            className="rounded-md p-1 opacity-70 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pine-600"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
