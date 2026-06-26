export interface Resume {
  id: number; filename: string; content_text: string; content_structured: string;
  file_size: number; file_type: string; created_at: string; updated_at: string;
}

export interface Interview {
  id: number; resume_id: number; company: string; level: string; position: string;
  jd?: string | null; duration?: number | null; question_min: number; question_max: number;
  status: 'in_progress' | 'completed'; total_score?: number | null; report_generated: boolean;
  created_at: string; completed_at?: string | null;
}

export interface Question {
  id: number; interview_id: number; order: number; text: string;
  status: 'pending' | 'current' | 'done'; evaluation_json?: string | null;
}

export interface Message {
  id: string; role: 'agent' | 'user'; content: string; is_streaming?: boolean;
}

export interface Dimension { name: string; score: number; comment: string; }

export interface Report {
  id: number; interview_id: number; total_score: number;
  dimensions: Dimension[]; strengths: string[]; weaknesses: string[];
  suggestions: string[]; summary: string; created_at: string;
}

export interface LibraryItem {
  id: number; interview_id?: number | null; category: string; tag: string;
  title: string; content: string; source: string; created_at: string; updated_at: string;
}
