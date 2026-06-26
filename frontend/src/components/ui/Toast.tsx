import { useState, useEffect, useCallback, createContext, useContext, type ReactNode } from 'react';

interface ToastItem { id: number; message: string; type: 'info' | 'error' | 'success'; }

interface ToastContextType {
  toast: (message: string, type?: 'info' | 'error' | 'success') => void;
}

const ToastCtx = createContext<ToastContextType>({ toast: () => {} });

export function useToast() { return useContext(ToastCtx); }

let _nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = useCallback((message: string, type: 'info' | 'error' | 'success' = 'info') => {
    const id = ++_nextId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  const colors: Record<string, string> = {
    error: 'var(--color-danger)',
    success: 'var(--color-success)',
    info: 'var(--color-accent)',
  };

  return (
    <ToastCtx.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map(t => (
          <div key={t.id}
            className="pointer-events-auto px-5 py-3 rounded-md shadow-raised text-sm font-medium text-white transition-all duration-200 animate-[fadeIn_0.2s]"
            style={{ background: colors[t.type] }}
          >
            {t.message}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
