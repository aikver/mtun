"use client";
import React, { useEffect, useState } from "react";
import { getRole, roleToDashboard, UserRole, getToken } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function RoleGate({ allowed, children }: { allowed: UserRole[]; children: React.ReactNode }) {
  const router = useRouter();
  const [status, setStatus] = useState<'checking' | 'ok'>('checking');

  useEffect(() => {
    let cancelled = false;
    const check = (attempt = 0) => {
      if (cancelled) return;
      const token = getToken();
      const r = getRole();
      if (!token && !r) {
        router.replace('/login');
        return;
      }
      if (!r && attempt < 5) {
        setTimeout(() => check(attempt + 1), 100);
        return;
      }
      if (!r) {
        // token exists but role missing; fall back to dashboard root
        router.replace('/dashboard');
        return;
      }
      if (!allowed.includes(r)) {
        router.replace(roleToDashboard(r));
        return;
      }
      setStatus('ok');
    };
    check();
    const onStorage = () => check(0);
    window.addEventListener('storage', onStorage);
    return () => { cancelled = true; window.removeEventListener('storage', onStorage); };
  }, [allowed, router]);

  if (status === 'checking') return <div style={{ padding: 24 }}>Loading...</div>;
  return <>{children}</>;
}
