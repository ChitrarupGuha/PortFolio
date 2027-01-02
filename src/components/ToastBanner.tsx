import { AlertTriangle, CheckCircle2, X } from 'lucide-react';

export interface ToastData {
  title: string;
  message: string;
  isError?: boolean;
}

interface ToastBannerProps {
  toast: ToastData | null;
  onDismiss: () => void;
}

export default function ToastBanner({ toast, onDismiss }: ToastBannerProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-16 right-4 z-50 max-w-sm flex items-start gap-3 px-4 py-3 rounded-xl border shadow-xl backdrop-blur-md ${
        toast.isError
          ? 'bg-white/95 dark:bg-[#190D0D]/95 border-[#DC2626]/40 text-[#991B1B] dark:text-[#FCA5A5]'
          : 'bg-white/95 dark:bg-[#0E0F14]/95 border-[#2563EB]/35 dark:border-[#60A5FA]/40 text-[#0C0D10] dark:text-[#F4F4F6]'
      }`}
    >
      {toast.isError ? (
        <AlertTriangle
          className="w-4 h-4 mt-0.5 shrink-0 text-[#DC2626] dark:text-[#F87171]"
          aria-hidden="true"
        />
      ) : (
        <CheckCircle2
          className="w-4 h-4 mt-0.5 shrink-0 text-[#2563EB] dark:text-[#60A5FA]"
          aria-hidden="true"
        />
      )}
      <div className="text-xs leading-relaxed flex-1">
        <div className="font-semibold">{toast.title}</div>
        <div className={toast.isError ? 'opacity-90' : 'text-[#52525B] dark:text-[#A1A1AA]'}>
          {toast.message}
        </div>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="opacity-60 hover:opacity-100 cursor-pointer shrink-0"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}
