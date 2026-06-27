import { useState, useEffect, useCallback, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import AppShell from '../components/layout/AppShell';
import { Icon } from '../components/icons/Icons';
import { useInterviewStore } from '../store/interview';
import { createSpeechRecognition } from '../lib/speech';
import { api, ApiError } from '../lib/api';
import type { Interview } from '../lib/types';

export default function InterviewPage() {
  const [searchParams] = useSearchParams();
  const interviewId = parseInt(searchParams.get('id') || '0');
  const store = useInterviewStore();
  const [inProgress, setInProgress] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);

  // Speech state
  const [isRecording, setIsRecording] = useState(false);
  const [speechText, setSpeechText] = useState('');
  const [inputText, setInputText] = useState('');
  const speechRef = useRef<ReturnType<typeof createSpeechRecognition>>();
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    api.listInterviews().then(d => {
      setInProgress(d.items.filter((iv: Interview) => iv.status === 'in_progress'));
      setLoading(false);
    }).catch(() => setLoading(false));
  }, []);

  // Start interview if ID provided
  useEffect(() => {
    if (interviewId) {
      api.getInterview(interviewId).then(iv => {
        store.setInterview(iv);
        store.connectSSE(interviewId);
      }).catch(e => store.setError(e.userMessage || '加载面试失败'));
    }
  }, [interviewId]);

  // Speech setup
  useEffect(() => {
    speechRef.current = createSpeechRecognition(
      (interim) => setSpeechText(prev => prev.replace(/\[暂识别\].*$/, '') + `[暂识别] ${interim}`),
      (final) => setSpeechText(prev => prev.replace(/\[暂识别\].*$/, '') + final + ' '),
      () => setIsRecording(false),
    );
    return () => { speechRef.current?.stop(); };
  }, []);

  const toggleMic = useCallback(() => {
    if (!speechRef.current?.isSupported) return;
    if (isRecording) {
      speechRef.current.stop();
      setIsRecording(false);
      // Move speech to input
      const clean = speechText.replace(/\[暂识别\].*$/, '').trim();
      setInputText(prev => prev + (prev ? ' ' : '') + clean);
      setSpeechText('');
    } else {
      setIsRecording(true);
      speechRef.current.start();
    }
  }, [isRecording, speechText]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  // Cleanup SSE on unmount
  useEffect(() => { return () => { store.closeSSE(); }; }, []);

  // No active interview
  if (!store.interview && !interviewId) {
    return (
      <AppShell>
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-2xl font-semibold">面试进行中</h1>
          <p className="text-base text-muted">与 AI 面试官实时对话，支持语音输入和流式问题。</p>
        </div>
        {!loading && inProgress.length > 0 ? (
          <div className="card">
            <h3 className="font-display text-lg font-semibold mb-4">可以继续的面试</h3>
            <div className="flex flex-col gap-3">
              {inProgress.map(iv => (
                <div key={iv.id} className="flex items-center justify-between p-4 border border-border-soft rounded-md bg-surface hover:shadow-raised transition-shadow">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-semibold">{iv.company} · {iv.position}</span>
                    <span className="text-sm text-muted">{iv.level} — {iv.created_at?.slice(0,10)}</span>
                  </div>
                  <a href={`/interview?id=${iv.id}`} className="btn btn-primary text-xs">继续面试</a>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-border-soft flex justify-center">
              <Link to="/create-interview" className="btn btn-primary">
                <Icon name="icon-plus" size={16} /> 创建新面试
              </Link>
            </div>
          </div>
        ) : !loading ? (
          <div className="flex flex-col items-center gap-4 py-12 text-center">
            <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-meta opacity-50">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
            <h2 className="font-display text-xl font-semibold">没有进行中的面试</h2>
            <p className="text-muted max-w-[50ch]">你需要先创建一场模拟面试才能进入对话。</p>
            <div className="flex gap-3 mt-2">
              <Link to="/create-interview" className="btn btn-primary">
                <Icon name="icon-plus" size={16} /> 创建新面试
              </Link>
              <Link to="/dashboard" className="btn btn-secondary">返回首页</Link>
            </div>
          </div>
        ) : null}
      </AppShell>
    );
  }

  // Active interview session
  const { messages, questions, streamingText, isStreaming, error, currentQuestionIndex, totalQuestions } = store;
  const answered = questions.filter(q => q.status === 'done').length;
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive or streaming text updates
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'instant' });
  }, [messages, streamingText]);

  // Mutex guards
  const noQuestionsYet = questions.length === 0;
  const inputDisabled = noQuestionsYet || isStreaming || store.interview?.status === 'completed';
  const canSend = !inputDisabled && inputText.trim().length > 0;

  const handleSend = () => {
    if (!canSend) return;
    setInputText('');
    store.sendAnswer(inputText.trim());
  };

  return (
    <AppShell>
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-2xl font-semibold">面试进行中</h1>
        <p className="text-base text-muted">
          {store.interview?.company} · {store.interview?.position} · {store.interview?.level}
          {answered > 0 && ` — 第 ${answered} / ${totalQuestions || '?'} 题已答`}
        </p>
      </div>

      <div className="grid grid-cols-[1fr_320px] gap-6 h-[calc(100vh-200px)] min-h-[500px] max-[1024px]:grid-cols-1 max-[1024px]:h-auto">
        {/* Chat Panel */}
        <div className="flex flex-col bg-bg border border-border rounded-lg overflow-hidden">
          <div className="py-4 px-5 bg-surface border-b border-border font-semibold text-sm text-fg-2 flex items-center gap-2">
            <span className={`w-2 h-2 rounded-full ${isStreaming ? 'bg-warn animate-pulse' : 'bg-success'}`} />
            {isStreaming ? 'AI 面试官正在输入…' : 'AI 面试官'}
          </div>
          <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
            {messages.map(msg => (
              <div key={msg.id} className={`flex flex-col max-w-[85%] gap-1 ${msg.role === 'agent' ? 'self-start' : 'self-end'}`}>
                <span className={`text-xs text-meta px-2 ${msg.role === 'user' ? 'text-right' : ''}`}>
                  {msg.role === 'agent' ? '面试官' : '你'}
                </span>
                <div className={`py-3 px-4 text-base ${msg.role === 'agent' ? 'msg-bubble-agent' : 'msg-bubble-user'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {streamingText && (
              <div className="flex flex-col max-w-[85%] gap-1 self-start">
                <span className="text-xs text-meta px-2">面试官</span>
                <div className="py-3 px-4 text-base msg-bubble-agent streaming-cursor">
                  {streamingText}
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Voice indicator */}
          {isRecording && (
            <div className="px-4 py-2 bg-danger/8 text-danger text-xs flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-danger animate-pulse" />
              正在聆听… {speechText && <span className="text-fg-2 truncate">{speechText.slice(0, 80)}</span>}
            </div>
          )}

          {/* Error banner */}
          {error && (
            <div className="px-4 py-2 bg-danger/8 text-danger text-sm flex items-center justify-between">
              <span>{error}</span>
              <button className="text-xs text-meta hover:text-fg" onClick={() => store.setError(null)}>✕</button>
            </div>
          )}

          {/* Input area */}
          <div className="p-4 border-t border-border flex gap-3 items-end bg-surface">
            <button
              className={`w-11 h-11 rounded-full border grid place-items-center shrink-0 transition-colors flex-shrink-0 ${
                inputDisabled ? 'border-border-soft bg-surface text-meta cursor-not-allowed opacity-50' :
                isRecording ? 'voice-btn recording !bg-danger !border-danger !text-white cursor-pointer border-border bg-bg hover:border-accent' :
                'border-border bg-bg cursor-pointer hover:border-accent'
              }`}
              onClick={toggleMic}
              disabled={inputDisabled}
              title={inputDisabled ? (noQuestionsYet ? '等待面试官提问…' : '面试官正在输入…') : (isRecording ? '停止录音' : '语音输入')}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="23" /><line x1="8" y1="23" x2="16" y2="23" />
              </svg>
            </button>
            <textarea
              ref={inputRef}
              className="flex-1 border border-border rounded-sm py-3 px-4 font-body text-base resize-none outline-none min-h-[44px] max-h-[120px] transition-colors focus:border-accent focus:shadow-[0_0_0_4px_rgba(0,113,227,0.35)] disabled:bg-surface disabled:text-meta disabled:cursor-not-allowed"
              rows={1}
              placeholder={noQuestionsYet ? '等待面试官提问…' : isStreaming ? '面试官正在输入…' : '输入你的回答… (Enter 发送，Shift+Enter 换行)'}
              value={inputText}
              onChange={e => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={inputDisabled}
            />
            <button
              className={`w-11 h-11 rounded-full border-none grid place-items-center shrink-0 transition-colors ${
                canSend ? 'bg-accent text-accent-on cursor-pointer hover:bg-accent-hover active:scale-95' :
                'bg-surface text-meta cursor-not-allowed opacity-40'
              }`}
              onClick={handleSend}
              disabled={!canSend}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                <line x1="22" y1="2" x2="11" y2="13" /><polygon points="22 2 15 22 11 13 2 9 22 2" />
              </svg>
            </button>
          </div>
        </div>

        {/* Question Panel */}
        <div className="bg-bg border border-border rounded-lg flex flex-col overflow-hidden">
          <div className="py-4 px-5 bg-surface border-b border-border font-semibold text-sm flex items-center justify-between">
            问题列表
            <span className="font-mono text-xs text-meta">{answered}/{totalQuestions || questions.length || 0}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2">
            {questions.length === 0 && (
              <div className="text-meta text-sm text-center py-8">准备生成面试问题…</div>
            )}
            {questions.map(q => (
              <div key={q.id} className={`p-3 rounded-sm text-sm border transition-colors ${
                q.status === 'current' ? 'border-accent bg-accent/6' :
                q.status === 'done' ? 'border-success bg-success/6' :
                'border-border-soft bg-surface'
              }`}>
                <div className="font-mono text-xs text-meta mb-1">Q{q.order}</div>
                {q.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}
