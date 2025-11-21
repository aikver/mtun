"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { fetcher } from "@/utils/fetcher";
import { setToken, setRole, roleToDashboard, UserRole, setUniversityId as persistUniversityId } from "@/lib/auth";

export default function RegisterPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [universityIdInput, setUniversityIdInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetcher("/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, universityId: universityIdInput }),
      });
      setToken(res.token);
      if (res?.user?.role) setRole(res.user.role as UserRole);
      persistUniversityId(res?.user?.universityId || null);
      const target = res?.user?.role ? roleToDashboard(res.user.role as UserRole) : "/dashboard";
      const abs = typeof window !== 'undefined' ? new URL(target, window.location.origin).toString() : target;
      try { window.location.replace(abs + (abs.includes('?') ? '&' : '?') + 'r=' + Date.now()); } catch {}
      router.replace(target);
    } catch (err: any) {
      setError(err?.message || "Register failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ padding: 24 }}>
      <h2>Register</h2>
      <form onSubmit={onSubmit} style={{ display: "grid", gap: 12, maxWidth: 360 }}>
        <input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
        <input placeholder="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <input placeholder="University ID" value={universityIdInput} onChange={(e) => setUniversityIdInput(e.target.value)} />
        <button type="submit" disabled={loading}>{loading ? 'Registering...' : 'Register'}</button>
        {error && <p style={{ color: "red" }}>{error}</p>}
      </form>
    </main>
  );
}
