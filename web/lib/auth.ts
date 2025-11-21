export const getToken = () => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('token');
};

export const setToken = (token: string) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('token', token);
};

export const clearToken = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('token');
};

export const setUniversityId = (id: string | null) => {
  if (typeof window === 'undefined') return;
  if (id) {
    window.localStorage.setItem('universityId', id);
  } else {
    window.localStorage.removeItem('universityId');
  }
};

export const getUniversityId = (): string | null => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('universityId');
};

export type UserRole = 'SUPER_ADMIN' | 'DEAN' | 'DATA_ENTRY' | 'VIEWER';

export const setRole = (role: UserRole) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem('role', role);
};

export const getRole = (): UserRole | null => {
  if (typeof window === 'undefined') return null;
  const r = window.localStorage.getItem('role');
  return (r as UserRole) || null;
};

export const clearRole = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('role');
};

export const clearAuth = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem('token');
  window.localStorage.removeItem('role');
  window.localStorage.removeItem('universityId');
};

export const roleToDashboard = (role: UserRole): string => {
  switch (role) {
    case 'SUPER_ADMIN':
      return '/sa/dashboard';
    case 'DEAN':
      return '/dashboard/dean';
    case 'DATA_ENTRY':
    default:
      return '/d/home';
    case 'VIEWER':
      return '/dashboard/viewer';
  }
};
