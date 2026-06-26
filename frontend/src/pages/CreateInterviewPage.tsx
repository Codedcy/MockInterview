import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { Icon } from '../components/icons/Icons';
import { api, ApiError } from '../lib/api';
import type { Resume } from '../lib/types';

export default function CreateInterviewPage() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState<number>(0);
  const [company, setCompany] = useState('');
  const [level, setLevel] = useState('');
  const [position, setPosition] = useState('');
  const [jd, setJd] = useState('');
  const [duration, setDuration] = useState<number>(30);
  const [qMin, setQMin] = useState(7);
  const [qMax, setQMax] = useState(9);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.listResumes().then(d => setResumes(d.items)).catch(() => {});
  }, []);

  const valid = resumeId > 0 && company.trim() && position.trim();

  const handleSubmit = async () => {
    if (!valid || submitting) return;
    setSubmitting(true); setError(null);
    try {
      const iv = await api.createInterview({
        resume_id: resumeId,
        company: company.trim(),
        level: level.trim() || '未指定',
        position: position.trim(),
        jd: jd.trim() || null,
        duration,
        question_min: qMin,
        question_max: qMax,
      });
      navigate(`/interview?id=${iv.id}`);
    } catch (e: any) {
      setError(e.userMessage || '创建失败');
    }
    setSubmitting(false);
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">创建模拟面试</h1>
        <p className="text-base text-muted">选择简历并配置目标公司与岗位信息，AI 将基于这些信息生成个性化面试。</p>
      </div>

      <div className="card">
        <div className="form-grid">
          <div className="field form-grid-full">
            <label>选择简历</label>
            <select value={resumeId || ''} onChange={e => setResumeId(Number(e.target.value))}>
              <option value="">— 请选择一份简历 —</option>
              {resumes.map(r => <option key={r.id} value={r.id}>{r.filename}</option>)}
            </select>
            <div className="text-xs text-muted">选择一份简历作为面试的基础背景</div>
          </div>
          <div className="field">
            <label>目标公司</label>
            <input type="text" value={company} onChange={e => setCompany(e.target.value)} placeholder="例如：字节跳动、阿里巴巴、腾讯…" />
          </div>
          <div className="field">
            <label>目标等级</label>
            <input type="text" value={level} onChange={e => setLevel(e.target.value)} placeholder="例如：P7、T9、高级、资深…" />
          </div>
          <div className="field">
            <label>目标岗位</label>
            <input type="text" value={position} onChange={e => setPosition(e.target.value)} placeholder="例如：前端工程师、全栈工程师…" />
          </div>

          <div className="field">
            <label>面试时长</label>
            <select value={duration || 'custom'} onChange={e => {
              const v = e.target.value;
              if (v === 'custom') { setDuration(0); setQMin(5); setQMax(15); }
              else if (v === '15') { setDuration(15); setQMin(5); setQMax(6); }
              else if (v === '30') { setDuration(30); setQMin(7); setQMax(9); }
              else { setDuration(45); setQMin(9); setQMax(12); }
            }}>
              <option value="15">15 分钟（约 5-6 题）</option>
              <option value="30">30 分钟（约 7-9 题）</option>
              <option value="45">45 分钟（约 9-12 题）</option>
              <option value="custom">自定义</option>
            </select>
          </div>
          <div className="field">
            <label>题量范围</label>
            <div className="flex items-center gap-2">
              <input type="number" min={1} max={20} value={qMin} onChange={e => setQMin(Number(e.target.value))} className="w-20" />
              <span className="text-muted">~</span>
              <input type="number" min={1} max={20} value={qMax} onChange={e => setQMax(Number(e.target.value))} className="w-20" />
              <span className="text-muted text-xs">题</span>
            </div>
          </div>

          <div className="field form-grid-full">
            <label>岗位描述（可选）</label>
            <textarea rows={4} value={jd} onChange={e => setJd(e.target.value)} placeholder="粘贴目标岗位的 JD 描述，AI 将据此调整面试重点…" />
            <div className="text-xs text-muted">提供 JD 可让 AI 更精准地匹配面试方向</div>
          </div>
        </div>

        {error && <div className="mt-4 text-sm text-danger">{error}</div>}

        <div className="flex gap-3 mt-6">
          <button className="btn btn-primary" disabled={!valid || submitting}
            style={{opacity: valid && !submitting ? 1 : 0.4, cursor: valid && !submitting ? 'pointer' : 'not-allowed'}}
            onClick={handleSubmit}
          >
            <Icon name="icon-play" size={16} />
            {submitting ? '创建中…' : '开始模拟面试'}
          </button>
          <button className="btn btn-secondary" onClick={() => { setCompany(''); setLevel(''); setPosition(''); setJd(''); setResumeId(0); }}>
            重置
          </button>
        </div>
      </div>
    </AppShell>
  );
}
