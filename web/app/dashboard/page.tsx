"use client";
import { useEffect, useState } from "react";
import { getRole, roleToDashboard, getToken } from "@/lib/auth";
import { useRouter } from "next/navigation";

export default function DashboardHome() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const token = getToken();
    const role = getRole();
    if (role) {
      router.replace(roleToDashboard(role));
      try { window.location.replace(roleToDashboard(role)); } catch {}
      return;
    }
    if (!token) {
      router.replace('/login');
      try { window.location.replace('/login'); } catch {}
      return;
    }
    setChecking(false);
  }, [router]);

  if (checking) return (
    <main style={{ padding: 24 }}>
      <p>Redirecting...</p>
    </main>
  );

  return (
    <main style={{ padding: 24 }}>
      <h2>Dashboard</h2>
      <p>Role not found. Choose a section:</p>
      <ul>
        <li><a href="/dashboard/dean">Dean</a></li>
        <li><a href="/dashboard/data-entry">Data Entry</a></li>
        <li><a href="/dashboard/super-admin">Super Admin</a></li>
        <li><a href="/dashboard/viewer">Viewer</a></li>
      </ul>
    </main>
  );
}
