import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { Icon } from '../components/icons/Icons';
import { api, ApiError } from '../lib/api';
import type { Resume } from '../lib/types';

export default function ResumesPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const load = () => {
    api.listResumes()
      .then(d => { setResumes(d.items); setError(null); })
      .catch(e => setError(e instanceof ApiError ? e.userMessage : '加载失败'))
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const allowed = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
    if (!allowed.includes(file.type)) {
      setError('该文件格式暂不支持，请上传 PDF 或 DOCX 格式的简历');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('文件大小超过 10MB 限制');
      return;
    }
    setUploading(true);
    setError(null);
    try {
      await api.uploadResume(file);
      if (fileRef.current) fileRef.current.value = '';
      load();
    } catch (e: any) {
      setError(e.userMessage || '上传失败');
    }
    setUploading(false);
  };

  const handleDelete = async (id: number) => {
    try { await api.deleteResume(id); load(); }
    catch (e: any) { setError(e.userMessage || '删除失败'); }
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold tracking-[-0.015em] leading-tight">简历管理</h1>
        <p className="text-base text-muted max-w-[60ch]">上传你的简历，用于创建针对性的模拟面试。</p>
      </div>

      <div className={`upload-zone ${uploading ? 'opacity-50 pointer-events-none' : ''}`}
        onClick={() => { if (!uploading) fileRef.current?.click(); }}>
        <div className="text-meta">
          <Icon name="icon-upload" size={36} />
        </div>
        <div className="text-base font-medium">{uploading ? '上传中…' : '点击或拖拽上传简历'}</div>
        <div className="text-sm text-muted">支持 PDF、DOCX 格式，最大 10 MB</div>
        <input ref={fileRef} type="file" accept=".pdf,.docx" className="hidden" onChange={handleUpload} disabled={uploading} />
      </div>

      {error && <div className="card text-center text-danger">{error}</div>}

      {loading ? <div className="text-muted text-center">加载中...</div> :
       resumes.length === 0 ? (
        <div className="text-center py-12 text-meta opacity-40">
          <Icon name="icon-file" size={40} />
          <p className="text-sm mt-3">还没有简历，上传第一份吧。</p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {resumes.map(r => (
            <div key={r.id} className="flex items-center justify-between p-4 px-5 bg-bg border border-border rounded-md hover:shadow-raised transition-shadow">
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold text-base">{r.filename}</span>
                <span className="text-sm text-muted">更新于 {r.updated_at?.slice(0,10)} · {Math.round(r.file_size/1024)} KB</span>
              </div>
              <div className="flex gap-2">
                <button className="btn btn-secondary text-xs" onClick={() => navigate(`/resume-preview?id=${r.id}`)}>
                  <Icon name="icon-eye" size={14} /> 预览
                </button>
                <button className="btn btn-danger text-xs" onClick={() => handleDelete(r.id)}>
                  <Icon name="icon-trash" size={14} /> 删除
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
