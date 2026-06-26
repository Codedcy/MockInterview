import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { api, ApiError } from '../lib/api';
import type { Resume } from '../lib/types';

export default function ResumePreviewPage() {
  const [searchParams] = useSearchParams();
  const id = parseInt(searchParams.get('id') || '0');
  const [resume, setResume] = useState<Resume | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) { setError('未指定要预览的简历'); return; }
    api.getResume(id)
      .then(setResume)
      .catch(e => setError(e instanceof ApiError ? e.userMessage : '加载失败'));
  }, [id]);

  if (error || !resume) return (
    <AppShell>
      <div className="flex flex-col items-center gap-3 py-12 text-meta text-center">
        <p className="text-sm max-w-[40ch]">{error || '未指定简历'}</p>
        <Link to="/resumes" className="btn btn-primary mt-3">前往简历管理</Link>
      </div>
    </AppShell>
  );

  const text = resume.content_structured || resume.content_text;

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">简历预览</h1>
        <p className="text-sm text-muted">{resume.filename} — 更新于 {resume.updated_at?.slice(0,10)}</p>
      </div>
      <div className="flex justify-center gap-3 mb-6">
        <Link to="/resumes" className="btn btn-secondary">返回简历列表</Link>
        <button className="btn btn-primary" onClick={() => window.print()}>打印 / 导出 PDF</button>
      </div>
      <div className="max-w-[800px] mx-auto bg-bg border border-border rounded-lg p-12 shadow-raised">
        <pre className="font-body text-sm leading-relaxed text-fg-2 whitespace-pre-wrap">{text}</pre>
      </div>
    </AppShell>
  );
}
