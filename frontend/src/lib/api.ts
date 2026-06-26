const BASE = '/api/v1';

export class ApiError extends Error {
  code: string; userMessage: string; detail?: string;
  constructor(code: string, userMessage: string, detail?: string) {
    super(userMessage); this.code = code; this.userMessage = userMessage; this.detail = detail;
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options?.headers as Record<string,string> },
    ...options,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({
      code: 'NETWORK_ERROR', userMessage: '网络连接失败，请检查网络后重试'
    }));
    throw new ApiError(body.code, body.userMessage, body.detail);
  }
  return res.json();
}

export const api = {
  listResumes: () => request<{items: any[]; total: number}>('/resumes'),
  getResume: (id: number) => request<any>(`/resumes/${id}`),
  uploadResume: (file: File) => {
    const fd = new FormData(); fd.append('file', file);
    return request<any>('/resumes', { method: 'POST', body: fd, headers: {} as any });
  },
  deleteResume: (id: number) => request<any>(`/resumes/${id}`, { method: 'DELETE' }),

  listInterviews: () => request<{items: any[]; total: number}>('/interviews'),
  getInterview: (id: number) => request<any>(`/interviews/${id}`),
  createInterview: (data: any) => request<any>('/interviews', { method: 'POST', body: JSON.stringify(data) }),
  deleteInterview: (id: number) => request<any>(`/interviews/${id}`, { method: 'DELETE' }),
  submitAnswer: (id: number, content: string) =>
    request<any>(`/interviews/${id}/answer`, { method: 'POST', body: JSON.stringify({content}) }),
  endInterview: (id: number) =>
    request<any>(`/interviews/${id}/end`, { method: 'POST' }),

  getReport: (id: number) => request<any>(`/reports/${id}`),
  getInterviewReport: (interviewId: number) => request<any>(`/interviews/${interviewId}/report`),

  listLibrary: (category?: string, search?: string) => {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search) params.set('search', search);
    return request<{items: any[]; total: number}>(`/library?${params}`);
  },
  updateLibraryItem: (id: number, content: string) =>
    request<any>(`/library/${id}`, { method: 'PATCH', body: JSON.stringify({content}) }),
};
