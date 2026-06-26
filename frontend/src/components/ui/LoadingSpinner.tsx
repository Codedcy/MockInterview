interface Props {
  text?: string;
  variant?: 'inline' | 'page' | 'card';
}

export function LoadingSpinner({ text = '加载中...', variant = 'inline' }: Props) {
  if (variant === 'page') {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-meta">
        <svg className="animate-spin" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/>
        </svg>
        <span className="text-sm">{text}</span>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div className="card flex items-center gap-3 text-meta py-8 justify-center">
        <svg className="animate-spin" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
          <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/>
        </svg>
        <span className="text-sm">{text}</span>
      </div>
    );
  }

  return (
    <span className="inline-flex items-center gap-2 text-meta text-sm">
      <svg className="animate-spin" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M21 12a9 9 0 1 1-6.219-8.56" strokeLinecap="round"/>
      </svg>
      {text}
    </span>
  );
}

/** Skeleton pulse placeholder for data-loading states */
export function SkeletonCard() {
  return (
    <div className="card animate-pulse">
      <div className="h-5 bg-surface rounded-sm w-1/3 mb-4" />
      <div className="h-4 bg-surface rounded-sm w-full mb-2" />
      <div className="h-4 bg-surface rounded-sm w-2/3" />
    </div>
  );
}
