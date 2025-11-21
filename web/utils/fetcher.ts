import { getToken } from "@/lib/auth";

const base = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';
const isAbsolute = (path: string) => /^https?:\/\//i.test(path);
export const buildApiUrl = (path: string) => isAbsolute(path) ? path : `${base}${path.startsWith('/') ? path : `/${path}`}`;

export async function authFetch(path: string, init: RequestInit = {}) {
  const url = buildApiUrl(path);
  const headers = new Headers(init.headers || {});
  const token = typeof window !== 'undefined' ? getToken() : null;
  if (token && !headers.has('authorization')) headers.set('authorization', `Bearer ${token}`);
  return fetch(url, { ...init, headers, credentials: init.credentials ?? 'include' });
}

export async function fetcher(path: string, init: RequestInit = {}) {
  const res = await authFetch(path, init);
  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try { const data = await res.json(); msg = data?.message || msg; } catch {}
    throw new Error(msg);
  }
  return res.json();
}
