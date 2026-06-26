import { useState } from 'react';

interface Props {
  message: string;
  detail?: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorCard({ message, detail, onRetry, onDismiss }: Props) {
  const [showDetail, setShowDetail] = useState(false);

  return (
    <div className="card border-danger/20 bg-danger/4">
      <div className="flex items-start gap-3">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="1.6" className="shrink-0 mt-0.5">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <div className="flex-1 min-w-0">
          <p className="text-sm text-fg-2 leading-relaxed">{message}</p>
          {detail && (
            <button
              className="text-xs text-meta hover:text-fg cursor-pointer border-none bg-none mt-1"
              onClick={() => setShowDetail(!showDetail)}
            >
              {showDetail ? '收起详情' : '查看详情'}
            </button>
          )}
          {showDetail && detail && (
            <pre className="mt-2 p-3 bg-surface rounded-sm text-xs text-meta overflow-auto whitespace-pre-wrap max-h-32">
              {detail}
            </pre>
          )}
        </div>
        <div className="flex gap-2 shrink-0">
          {onRetry && (
            <button className="btn btn-primary text-xs" onClick={onRetry}>重试</button>
          )}
          {onDismiss && (
            <button className="text-meta hover:text-fg cursor-pointer border-none bg-none text-sm" onClick={onDismiss}>✕</button>
          )}
        </div>
      </div>
    </div>
  );
}
