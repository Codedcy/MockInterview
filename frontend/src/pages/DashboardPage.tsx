import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { api, ApiError } from '../lib/api';
import type { Interview } from '../lib/types';

export default function DashboardPage() {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [resumeCount, setResumeCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.listInterviews(), api.listResumes()])
      .then(([ivData, resumeData]) => {
        setInterviews(ivData.items);
        setResumeCount(resumeData.total);
      })
      .catch(e => setError(e instanceof ApiError ? e.userMessage : '加载失败'))
      .finally(() => setLoading(false));
  }, []);

  const completed = interviews.filter(iv => iv.status === 'completed');
  const avgScore = completed.length
    ? Math.round(completed.reduce((s, iv) => s + (iv.total_score || 0), 0) / completed.length)
    : null;

  if (loading) return <AppShell><div className="text-muted">加载中...</div></AppShell>;
  if (error) return <AppShell><div className="card text-center text-danger">{error}</div></AppShell>;

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.015em] leading-tight">首页概览</h1>
        <p className="text-base text-muted max-w-[60ch]">追踪你的模拟面试进度，发现提升机会。</p>
      </div>

      <div className="stats-grid">
        <div className="bg-bg rounded-lg border border-border p-6 flex flex-col gap-1">
          <span className="font-display text-2xl font-semibold">{interviews.length}</span>
          <span className="text-sm text-muted">总面试次数</span>
        </div>
        <div className="bg-bg rounded-lg border border-border p-6 flex flex-col gap-1">
          <span className="font-display text-2xl font-semibold">{completed.length}</span>
          <span className="text-sm text-muted">已完成</span>
        </div>
        <div className="bg-bg rounded-lg border border-border p-6 flex flex-col gap-1">
          <span className="font-display text-2xl font-semibold">{avgScore !== null ? `${avgScore}分` : '—'}</span>
          <span className="text-sm text-muted">平均得分</span>
        </div>
        <div className="bg-bg rounded-lg border border-border p-6 flex flex-col gap-1">
          <span className="font-display text-2xl font-semibold">{resumeCount}</span>
          <span className="text-sm text-muted">简历数量</span>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display text-lg font-semibold">最近面试</h3>
          <Link to="/create-interview" className="btn btn-primary">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            新建面试
          </Link>
        </div>
        {interviews.length === 0 ? (
          <div className="text-center py-12 text-meta opacity-40">
            <p className="text-sm">还没有面试记录，创建你的第一次模拟面试吧。</p>
          </div>
        ) : (
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">公司</th>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">岗位</th>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">等级</th>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">日期</th>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">状态</th>
                <th className="text-left py-3 px-4 font-semibold text-meta text-xs uppercase tracking-[0.06em] border-b border-border">得分</th>
              </tr>
            </thead>
            <tbody>
              {interviews.slice(0, 5).map(iv => (
                <tr key={iv.id} className="hover:bg-surface">
                  <td className="py-3 px-4 border-b border-border-soft font-semibold">{iv.company}</td>
                  <td className="py-3 px-4 border-b border-border-soft">{iv.position}</td>
                  <td className="py-3 px-4 border-b border-border-soft">{iv.level}</td>
                  <td className="py-3 px-4 border-b border-border-soft text-muted">{iv.created_at?.slice(0,10)}</td>
                  <td className="py-3 px-4 border-b border-border-soft">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-pill text-xs font-semibold ${
                      iv.status === 'completed' ? 'bg-success/12 text-success' : 'bg-accent/10 text-accent'
                    }`}>
                      {iv.status === 'completed' ? '已完成' : '进行中'}
                    </span>
                  </td>
                  <td className="py-3 px-4 border-b border-border-soft font-mono font-semibold">
                    {iv.total_score !== null ? `${iv.total_score}分` : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </AppShell>
  );
}
