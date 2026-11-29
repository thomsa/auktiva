import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from "react";
import { useTranslations } from "next-intl";

interface Toast {
  id: string;
  message: string;
  type: "success" | "error" | "info" | "warning";
}

interface ToastContextType {
  toasts: Toast[];
  showToast: (message: string, type?: Toast["type"]) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback(
    (message: string, type: Toast["type"] = "success") => {
      const id = Math.random().toString(36).substring(2, 9);
      setToasts((prev) => [...prev, { id, message, type }]);

      // Auto-remove after 4 seconds
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4000);
    },
    [],
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return context;
}

// The status shows in the icon's colour; the toast itself is a sheet.
const toastIcons: Record<Toast["type"], string> = {
  success: "icon-[tabler--circle-check] text-success",
  error: "icon-[tabler--alert-circle] text-error",
  warning: "icon-[tabler--alert-triangle] text-warning",
  info: "icon-[tabler--info-circle] text-pen",
};

function ToastItem({
  toast,
  removeToast,
}: {
  toast: Toast;
  removeToast: (id: string) => void;
}) {
  const t = useTranslations("common");

  return (
    <div
      className="pointer-events-auto flex w-full cursor-pointer items-center gap-2.5 rounded-lg border border-hair bg-base-100 py-2 pl-4 pr-2 text-sm font-semibold text-base-content shadow-lift-hover animate-[fade-in-up_450ms_var(--ease)_both] md:w-auto md:min-w-72 md:max-w-md"
      onClick={() => removeToast(toast.id)}
    >
      <span
        aria-hidden="true"
        className={`${toastIcons[toast.type]} size-[18px] shrink-0`}
      ></span>
      <span className="min-w-0 flex-1 py-1">{toast.message}</span>
      <button
        type="button"
        aria-label={t("close")}
        className="btn btn-ghost btn-square btn-sm shrink-0"
        onClick={(event) => {
          event.stopPropagation();
          removeToast(toast.id);
        }}
      >
        <span
          aria-hidden="true"
          className="icon-[tabler--x] size-4 text-ink-3"
        ></span>
      </button>
    </div>
  );
}

function ToastContainer({
  toasts,
  removeToast,
}: {
  toasts: Toast[];
  removeToast: (id: string) => void;
}) {
  const errors = toasts.filter((toast) => toast.type === "error");
  const others = toasts.filter((toast) => toast.type !== "error");

  // Screen readers hear each toast's message once, from two visually hidden
  // live regions that are always mounted: errors are assertive, everything
  // else polite. They hold only the message, so the close button is never
  // announced with it. The visible stack is not a live region; its toasts
  // stay readable and their close buttons keyboard reachable. Under 768px
  // the stack sits above the phone tab bar (64px plus the safe area).
  return (
    <>
      <div aria-live="assertive" className="sr-only">
        {errors.map((toast) => (
          <p key={toast.id}>{toast.message}</p>
        ))}
      </div>
      <div aria-live="polite" className="sr-only">
        {others.map((toast) => (
          <p key={toast.id}>{toast.message}</p>
        ))}
      </div>
      <div className="pointer-events-none fixed inset-x-3 bottom-[calc(80px+env(safe-area-inset-bottom))] z-[60] flex flex-col items-center gap-2 md:bottom-6">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} removeToast={removeToast} />
        ))}
      </div>
    </>
  );
}
