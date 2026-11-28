"use client";

import { useStore } from "@/hooks/useStore";
import { CloseIcon } from "@/components/site/icons";

export default function Toast() {
  const { toasts, dismissToast } = useStore();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-6 right-6 z-[90] flex w-[min(92vw,360px)] flex-col gap-2" role="status" aria-live="polite">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start justify-between gap-4 rounded-none border border-[#D8D0C3] bg-[#FAF8F5] px-4 py-3 font-sans text-xs text-[#4A443C] shadow-xl"
        >
          <span className="leading-relaxed">{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => dismissToast(toast.id)}
            className="text-[#8A8174] transition-colors hover:text-[#201E1C]"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
