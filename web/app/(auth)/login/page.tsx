"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { fetcher } from "@/utils/fetcher";
import { setToken, setRole, roleToDashboard, UserRole, getToken, getRole, setUniversityId } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/lib/theme";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { t } = useI18n();
  const { tenant } = useTheme();
  const ssoUrl = process.env.NEXT_PUBLIC_SSO_URL;

  // If already authenticated, bounce to dashboard
  useEffect(() => {
    const token = getToken();
    const role = getRole();
    if (token && role) {
      const target = roleToDashboard(role);
      router.replace(target);
      try { window.location.replace(target); } catch {}
    }
  }, [router]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    // Simple client validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { setError('Email format is invalid'); return; }
    if (!password) { setError('Password is required'); return; }
    setLoading(true);
    try {
      const res = await fetcher("/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, tenant }),
      });
      setToken(res.token);
      if (res?.user?.role) setRole(res.user.role as UserRole);
      setUniversityId(res?.user?.universityId || null);
      const target = res?.user?.role ? roleToDashboard(res.user.role as UserRole) : "/dashboard";
      // Prefer hard navigation to avoid client routing glitches
      const abs = typeof window !== 'undefined' ? new URL(target, window.location.origin).toString() : target;
      try { window.location.replace(abs + (abs.includes('?') ? '&' : '?') + 'r=' + Date.now()); } catch {}
      // Also attempt SPA replacement as a secondary route
      router.replace(target);
    } catch (err: any) {
      setError(err?.message || "Login failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main style={{ minHeight:'calc(100vh - 60px)', display:'grid', placeItems:'center', padding: 24, background:
      'linear-gradient(135deg, rgba(10,102,194,0.06), transparent 40%), linear-gradient(315deg, rgba(250,204,21,0.06), transparent 40%)'
    }}>
      <section className="card" aria-label="Login" style={{ width: 420, padding:28 }}>
        <div style={{ display:'grid', gap:10, textAlign:'center', marginBottom: 10 }}>
          <span style={{ display:'inline-block', alignSelf:'center', padding:'6px 12px', borderRadius:10, background:'var(--accent)', color:'#fff', fontWeight:700, width:'fit-content' }}>{tenant}</span>
          <div style={{ fontSize: 20, fontWeight: 700 }}>MTUN Deans Information System</div>
        </div>
        <form onSubmit={onSubmit} style={{ display: "grid", gap: 12 }}>
          <label>
            {t('email')}
            <input autoComplete="username" placeholder="name@mtun.local" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            {t('password')}
            <input autoComplete="current-password" placeholder="••••••••" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
          <button type="submit" disabled={loading}>{loading ? '…' : t('sign_in')}</button>
          {error && <p role="alert" style={{ color: '#b91c1c' }}>{error}</p>}
          <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--muted)' }}>
            <a href="/faq">Forgot Password</a>
            <a href="/faq">{t('faq')}</a>
          </div>
        </form>
        {ssoUrl && (
          <div style={{ textAlign:'center', marginTop: 8 }}>
            <a href={ssoUrl}><button type="button">Sign in with SSO</button></a>
          </div>
        )}
      </section>
    </main>
  );
}
