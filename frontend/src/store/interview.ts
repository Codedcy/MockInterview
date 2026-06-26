import { create } from 'zustand';
import type { Interview, Question, Message } from '../lib/types';
import { api } from '../lib/api';

interface InterviewState {
  interview: Interview | null;
  questions: Question[];
  messages: Message[];
  isStreaming: boolean;
  streamingText: string;
  currentQuestionIndex: number;
  totalQuestions: number;
  error: string | null;

  connectSSE: (interviewId: number) => void;
  closeSSE: () => void;
  sendAnswer: (text: string) => Promise<void>;
  endInterview: () => Promise<void>;
  setError: (msg: string | null) => void;
  setInterview: (iv: Interview) => void;
}

let _eventSource: EventSource | null = null;

export const useInterviewStore = create<InterviewState>((set, get) => ({
  interview: null, questions: [], messages: [], isStreaming: false,
  streamingText: '', currentQuestionIndex: 0, totalQuestions: 0, error: null,

  connectSSE: async (interviewId) => {
    get().closeSSE();

    // 1. Start interview agent via POST (returns immediately)
    try {
      const resp = await fetch(`/api/v1/interviews/${interviewId}/start`, { method: 'POST' });
      if (!resp.ok) {
        const err = await resp.json().catch(() => ({}));
        set({ error: (err as any).userMessage || '无法启动面试' });
        return;
      }
    } catch (e) {
      set({ error: '无法连接服务，启动面试失败' });
      return;
    }

    // 2. Connect to SSE event stream via GET
    const es = new EventSource(`/api/v1/interviews/${interviewId}/stream`);
    _eventSource = es;

    es.addEventListener('start', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set({ totalQuestions: d.total_questions });
    });

    es.addEventListener('token', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set(s => ({ isStreaming: true, streamingText: s.streamingText + d.text }));
    });

    es.addEventListener('question', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set(s => ({
        messages: s.streamingText
          ? [...s.messages, { id: crypto.randomUUID(), role: 'agent', content: s.streamingText }]
          : s.messages,
        streamingText: '', isStreaming: false,
        questions: [...s.questions, { id: d.id, interview_id: interviewId, order: d.order, text: d.text, status: 'current' as const }],
        currentQuestionIndex: d.order,
      }));
    });

    es.addEventListener('follow_up', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set(s => ({
        messages: [...s.messages, { id: crypto.randomUUID(), role: 'agent', content: d.text }],
        streamingText: '', isStreaming: false,
      }));
    });

    es.addEventListener('evaluation', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      if (d.result === 'passed') {
        set(s => ({
          questions: s.questions.map(q =>
            q.id === d.question_id ? { ...q, status: 'done' as const } : q
          ),
        }));
      }
    });

    es.addEventListener('hint', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set(s => ({
        messages: [...s.messages, { id: crypto.randomUUID(), role: 'agent', content: d.text }],
        streamingText: '', isStreaming: false,
      }));
    });

    es.addEventListener('complete', (e: MessageEvent) => {
      const d = JSON.parse(e.data);
      set({ isStreaming: false });
      get().closeSSE();
      window.location.href = `/report?interviewId=${d.interview_id}`;
    });

    // Server-sent agent errors (named "agent_error")
    es.addEventListener('agent_error', (e: MessageEvent) => {
      try {
        const d = JSON.parse(e.data);
        set({ error: d.userMessage || '面试过程出现异常', isStreaming: false });
      } catch {
        set({ error: '面试过程出现异常', isStreaming: false });
      }
    });

    // EventSource connection errors (NOT server errors)
    es.addEventListener('error', () => {
      // Only show disconnect message if we were actually streaming (connected before)
      const { interview } = get();
      if (interview) {
        set(s => ({ error: s.error || '连接断开，正在重连…' }));
      }
    });
  },

  closeSSE: () => {
    if (_eventSource) { _eventSource.close(); _eventSource = null; }
  },

  sendAnswer: async (text) => {
    const { interview, isStreaming, questions } = get();
    // Guard: must have interview, must not be streaming, must have questions loaded
    if (!interview || isStreaming || questions.length === 0) return;
    set(s => ({
      messages: [...s.messages, { id: crypto.randomUUID(), role: 'user', content: text }],
      error: null,
    }));
    try {
      await api.submitAnswer(interview.id, text);
    } catch (e: any) {
      set({ error: e.userMessage || '发送失败，请重试' });
    }
  },

  endInterview: async () => {
    const { interview } = get();
    if (!interview) return;
    try { await api.endInterview(interview.id); } catch {}
  },

  setError: (msg) => set({ error: msg }),
  setInterview: (iv) => set({ interview: iv }),
}));
