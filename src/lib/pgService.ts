/**
 * pgService.ts
 * Thay thế firestoreService.ts — CRUD qua PostgreSQL REST API (/api/*).
 * Export alias `firestoreService` để App.tsx không phải đổi tên.
 */
import { Student, Exam, Question, Submission, OnlineUser, QuestionBank } from '../types';

const BASE = '/api';

// ─── Utility ─────────────────────────────────────────────────────────────────

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);
    throw new Error(`API ${path} — ${res.status}: ${text}`);
  }
  return res.json() as Promise<T>;
}

// ─── Real-time polling (thay thế onSnapshot) ─────────────────────────────────

type Unsubscribe = () => void;

export function listenCollection<T>(
  collectionName: string,
  onUpdate: (data: T[]) => void,
  onError?: (err: Error) => void,
  intervalMs = 3000
): Unsubscribe {
  let active = true;

  const fetchData = async () => {
    try {
      const data = await apiFetch<T[]>(`/${collectionName}`);
      if (active) onUpdate(data);
    } catch (err) {
      if (active && onError) onError(err as Error);
      else console.error(`[pgService] Poll lỗi (${collectionName}):`, err);
    }
  };

  fetchData();
  const timer = setInterval(fetchData, intervalMs);
  return () => { active = false; clearInterval(timer); };
}

// ─── Seed noop (seed thực hiện qua database/seed.sql) ────────────────────────

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const seedDatabaseIfEmpty = async (..._args: unknown[]) => {
  console.log('[pgService] Seed qua database/seed.sql — bỏ qua ở runtime.');
};

// ─── pgService (CRUD) ─────────────────────────────────────────────────────────

export const pgService = {
  // Students
  saveStudent:   (s: Student)      => apiFetch(`/students/${s.username}`,   { method: 'PUT', body: JSON.stringify(s) }),
  deleteStudent: (username: string) => apiFetch(`/students/${username}`,     { method: 'DELETE' }),

  // Exams
  saveExam:   (e: Exam)  => apiFetch(`/exams/${e.id}`,   { method: 'PUT', body: JSON.stringify(e) }),
  deleteExam: (id: string) => apiFetch(`/exams/${id}`,   { method: 'DELETE' }),

  // Questions
  saveQuestion:   (q: Question)  => apiFetch(`/questions/${q.id}`,   { method: 'PUT', body: JSON.stringify(q) }),
  deleteQuestion: (id: string)   => apiFetch(`/questions/${id}`,     { method: 'DELETE' }),

  // Banks
  saveBank:   (b: QuestionBank) => apiFetch(`/banks/${b.id}`,   { method: 'PUT', body: JSON.stringify(b) }),
  deleteBank: (id: string)      => apiFetch(`/banks/${id}`,     { method: 'DELETE' }),

  // Submissions
  saveSubmission:   (sub: Submission) => apiFetch(`/submissions/${sub.id}`,   { method: 'PUT', body: JSON.stringify(sub) }),
  deleteSubmission: (id: string)      => apiFetch(`/submissions/${id}`,       { method: 'DELETE' }),

  // Online Users
  saveOnlineUser:   (ou: OnlineUser)   => apiFetch(`/online_users/${ou.username}`, { method: 'PUT', body: JSON.stringify(ou) }),
  deleteOnlineUser: (username: string) => apiFetch(`/online_users/${username}`,    { method: 'DELETE' }),
};

// Alias để App.tsx import không cần đổi tên
export const firestoreService = pgService;
