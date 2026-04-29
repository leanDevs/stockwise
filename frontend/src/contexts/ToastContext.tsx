import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { FiAlertTriangle, FiCheckCircle, FiInfo, FiX } from 'react-icons/fi';

export type ToastTone = 'error' | 'success' | 'info';

type ToastItem = {
  id: number;
  tone: ToastTone;
  message: string;
};

type ShowToastOptions = {
  durationMs?: number;
};

type ToastContextValue = {
  showToast: (tone: ToastTone, message: string, options?: ShowToastOptions) => void;
  dismissToast: (id: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);
const DEFAULT_TOAST_DURATION_MS = 4200;
let nextToastId = 1;

const renderToneIcon = (tone: ToastTone) => {
  if (tone === 'success') {
    return React.createElement(FiCheckCircle as React.ComponentType);
  }

  if (tone === 'error') {
    return React.createElement(FiAlertTriangle as React.ComponentType);
  }

  return React.createElement(FiInfo as React.ComponentType);
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timeoutRef = useRef<Record<number, ReturnType<typeof setTimeout>>>({});

  const dismissToast = useCallback((id: number) => {
    setToasts((previous) => previous.filter((toast) => toast.id !== id));

    if (timeoutRef.current[id]) {
      clearTimeout(timeoutRef.current[id]);
      delete timeoutRef.current[id];
    }
  }, []);

  const showToast = useCallback(
    (tone: ToastTone, message: string, options?: ShowToastOptions) => {
      const trimmedMessage = String(message || '').trim();
      if (!trimmedMessage) {
        return;
      }

      const id = nextToastId++;
      setToasts((previous) => [...previous, { id, tone, message: trimmedMessage }]);

      timeoutRef.current[id] = setTimeout(() => {
        dismissToast(id);
      }, options?.durationMs ?? DEFAULT_TOAST_DURATION_MS);
    },
    [dismissToast],
  );

  React.useEffect(() => {
    return () => {
      Object.values(timeoutRef.current).forEach((timeoutId) => clearTimeout(timeoutId));
      timeoutRef.current = {};
    };
  }, []);

  const value = useMemo(
    () => ({
      showToast,
      dismissToast,
    }),
    [showToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite" aria-relevant="additions text">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.tone}`}>
            <div className="toast__icon" aria-hidden="true">
              {renderToneIcon(toast.tone)}
            </div>
            <p className="toast__message">{toast.message}</p>
            <button
              type="button"
              className="toast__close"
              aria-label="Dismiss notification"
              onClick={() => dismissToast(toast.id)}
            >
              {React.createElement(FiX as React.ComponentType)}
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }

  return context;
};
