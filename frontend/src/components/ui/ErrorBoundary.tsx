import { Component, type ReactNode } from 'react';
import { Link } from 'react-router-dom';

interface Props { children: ReactNode; }
interface State { hasError: boolean; error: Error | null; }

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex flex-col items-center gap-3 py-12 text-center">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-meta opacity-40">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <h3 className="font-display text-lg font-semibold">页面显示异常</h3>
          <p className="text-sm text-muted max-w-[40ch]">请尝试刷新页面，或返回首页</p>
          <details className="text-xs text-meta max-w-[60ch] text-left">
            <summary className="cursor-pointer hover:text-fg">查看详情</summary>
            <pre className="mt-2 p-3 bg-surface rounded-sm overflow-auto whitespace-pre-wrap">{this.state.error?.message}</pre>
          </details>
          <div className="flex gap-3 mt-2">
            <button className="btn btn-primary" onClick={() => window.location.reload()}>刷新页面</button>
            <Link to="/" className="btn btn-secondary">返回首页</Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
