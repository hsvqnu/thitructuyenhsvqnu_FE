/**
 * pgService.ts
 * PostgreSQL REST API Service
 * FE <-> Render Backend
 */

import {
  Student,
  Exam,
  Question,
  Submission,
  OnlineUser,
  QuestionBank,
} from '../types';

// Backend URL từ Vercel/Vite Environment
const BASE =
  import.meta.env.VITE_BACKEND_URL ||
  'https://hsvqnu-exam-system.onrender.com';

// ───────────────────────────────────────────────────────────────
// Utility
// ───────────────────────────────────────────────────────────────

async function apiFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const url = `${BASE}/api${path}`;

  console.log('[API]', url);

  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  if (!res.ok) {
    const text = await res.text().catch(() => res.statusText);

    throw new Error(
      `API Error ${res.status}\nURL: ${url}\nMessage: ${text}`
    );
  }

  return res.json() as Promise<T>;
}

// ───────────────────────────────────────────────────────────────
// Realtime Polling
// ───────────────────────────────────────────────────────────────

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
      const data = await apiFetch<T[]>(
        `/${collectionName}`
      );

      if (active) {
        onUpdate(data);
      }
    } catch (err) {
      if (active && onError) {
        onError(err as Error);
      } else {
        console.error(
          `[pgService] Poll lỗi (${collectionName})`,
          err
        );
      }
    }
  };

  fetchData();

  const timer = setInterval(fetchData, intervalMs);

  return () => {
    active = false;
    clearInterval(timer);
  };
}

// ───────────────────────────────────────────────────────────────
// Seed
// ───────────────────────────────────────────────────────────────

export const seedDatabaseIfEmpty = async (
  ..._args: unknown[]
) => {
  console.log(
    '[pgService] Seed qua database/seed.sql'
  );
};

// ───────────────────────────────────────────────────────────────
// CRUD Service
// ───────────────────────────────────────────────────────────────

export const pgService = {
  // STUDENTS
  saveStudent: (s: Student) =>
    apiFetch(`/students/${s.username}`, {
      method: 'PUT',
      body: JSON.stringify(s),
    }),

  deleteStudent: (username: string) =>
    apiFetch(`/students/${username}`, {
      method: 'DELETE',
    }),

  // EXAMS
  saveExam: (e: Exam) =>
    apiFetch(`/exams/${e.id}`, {
      method: 'PUT',
      body: JSON.stringify(e),
    }),

  deleteExam: (id: string) =>
    apiFetch(`/exams/${id}`, {
      method: 'DELETE',
    }),

  // QUESTIONS
  saveQuestion: (q: Question) =>
    apiFetch(`/questions/${q.id}`, {
      method: 'PUT',
      body: JSON.stringify(q),
    }),

  deleteQuestion: (id: string) =>
    apiFetch(`/questions/${id}`, {
      method: 'DELETE',
    }),

  // QUESTION BANKS
  saveBank: (b: QuestionBank) =>
    apiFetch(`/banks/${b.id}`, {
      method: 'PUT',
      body: JSON.stringify(b),
    }),

  deleteBank: (id: string) =>
    apiFetch(`/banks/${id}`, {
      method: 'DELETE',
    }),

  // SUBMISSIONS
  saveSubmission: (sub: Submission) =>
    apiFetch(`/submissions/${sub.id}`, {
      method: 'PUT',
      body: JSON.stringify(sub),
    }),

  deleteSubmission: (id: string) =>
    apiFetch(`/submissions/${id}`, {
      method: 'DELETE',
    }),

  // ONLINE USERS
  saveOnlineUser: (ou: OnlineUser) =>
    apiFetch(`/online_users/${ou.username}`, {
      method: 'PUT',
      body: JSON.stringify(ou),
    }),

  deleteOnlineUser: (username: string) =>
    apiFetch(`/online_users/${username}`, {
      method: 'DELETE',
    }),
};

// Giữ tương thích code cũ
export const firestoreService = pgService;