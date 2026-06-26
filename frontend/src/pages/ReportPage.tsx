import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { api, ApiError } from '../lib/api';
import type { Report, Interview } from '../lib/types';

export default function ReportPage() {
  const [searchParams] = useSearchParams();
  const interviewId = parseInt(searchParams.get('interviewId') || '0');
  const [tab, setTab] = useState<'current' | 'history'>('current');
  const [report, setReport] = useState<Report | null>(null);
  const [history, setHistory] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      api.listInterviews(),
      interviewId ? api.getInterviewReport(interviewId).catch(() => null) : Promise.resolve(null),
    ]).then(([ivData, rpt]) => {
      setHistory(ivData.items.filter((iv: Interview) => iv.status === 'completed'));
      if (rpt) { setReport(rpt); setTab('current'); }
      else { setTab('history'); }
      if (!rpt && ivData.items.filter((iv: Interview) => iv.status === 'completed').length === 0) {
        setError('还没有面试报告');
      }
    }).catch(e => setError(e instanceof ApiError ? e.userMessage : '加载失败'))
    .finally(() => setLoading(false));
  }, [interviewId]);

  if (loading) return <AppShell><div className="text-muted">加载中...</div></AppShell>;

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">面试报告</h1>
        <p className="text-base text-muted">查看面试评估结果和提升建议</p>
      </div>

      {error ? (
        <div className="text-center py-12 text-meta">
          <p className="text-sm">{error}</p>
        </div>
      ) : (
        <>
          {(report && history.length > 0) && (
            <div className="flex gap-1 mb-6 border-b border-border">
              <button className={`py-2 px-4 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'current' ? 'text-accent border-accent font-semibold' : 'text-muted border-transparent hover:text-fg'}`}
                onClick={() => setTab('current')}>当前报告</button>
              <button className={`py-2 px-4 text-sm font-medium border-b-2 -mb-px transition-colors ${tab === 'history' ? 'text-accent border-accent font-semibold' : 'text-muted border-transparent hover:text-fg'}`}
                onClick={() => setTab('history')}>历史报告</button>
            </div>
          )}

          {tab === 'current' && report && <ReportView report={report} />}

          {tab === 'history' && history.length > 0 && (
            <div className="flex flex-col gap-3">
              {history.map(iv => (
                <a key={iv.id} href={`/report?interviewId=${iv.id}`}
                  className="flex items-center justify-between p-4 border border-border rounded-md bg-bg hover:shadow-raised hover:border-accent cursor-pointer no-underline text-fg transition-shadow">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-full flex items-center justify-center font-display text-lg font-semibold bg-accent/10 text-accent">
                      {iv.total_score || '—'}
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-semibold">{iv.company} · {iv.position}</span>
                      <span className="text-sm text-muted">{iv.level} — {iv.created_at?.slice(0,10)}</span>
                    </div>
                  </div>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><polyline points="9 18 15 12 9 6"/></svg>
                </a>
              ))}
            </div>
          )}
        </>
      )}
    </AppShell>
  );
}

function ReportView({ report }: { report: Report }) {
  const deg = report.total_score / 100 * 360;
  const style = { '--score-deg': deg } as React.CSSProperties;

  return (
    <>
      <div className="flex gap-8 items-center p-6 bg-surface rounded-lg border border-border">
        <div className="score-ring" style={style}>
          <span className="relative z-10 font-display text-2xl font-semibold">{report.total_score}</span>
        </div>
        <div className="flex flex-col gap-1">
          <h2 className="font-display text-xl font-semibold">综合评价 {report.total_score} 分</h2>
          <p className="text-sm text-muted">{report.summary}</p>
        </div>
      </div>

      <div className="card mt-8">
        <h3 className="font-display text-lg font-semibold mb-4">各维度得分</h3>
        <div className="flex flex-col gap-3">
          {report.dimensions.map((d, i) => {
            const color = d.score >= 85 ? 'var(--color-success)' : d.score >= 70 ? 'var(--color-accent)' : 'var(--color-warn)';
            return (
              <div key={i} className="flex items-center gap-3">
                <span className="w-[100px] text-sm font-medium">{d.name}</span>
                <div className="flex-1 h-2 bg-surface rounded-pill overflow-hidden">
                  <div className="h-full rounded-pill" style={{width:`${d.score}%`,background:color}} />
                </div>
                <span className="font-mono text-sm font-semibold w-9 text-right">{d.score}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-8">
        <div className="card">
          <h3 className="font-display text-lg font-semibold mb-4" style={{color:'var(--color-success)'}}>优势亮点</h3>
          <ul className="list-none flex flex-col gap-2">
            {report.strengths.map((s, i) => (
              <li key={i} className="py-3 px-4 text-sm bg-success/8 border-l-[3px] border-success">{s}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3 className="font-display text-lg font-semibold mb-4" style={{color:'var(--color-warn)'}}>待提升项</h3>
          <ul className="list-none flex flex-col gap-2">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="py-3 px-4 text-sm bg-warn/8 border-l-[3px] border-warn">{w}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card mt-8">
        <h3 className="font-display text-lg font-semibold mb-4">提升建议</h3>
        <div className="flex flex-col gap-3">
          {report.suggestions.map((sg, i) => (
            <div key={i} className="p-4 bg-surface rounded-md border border-border-soft text-sm">
              <strong className="text-accent">{i + 1}.</strong> {sg}
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
