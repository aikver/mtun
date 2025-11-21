"use client";
import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { fetcher } from "@/utils/fetcher";
import { setRole, setToken, roleToDashboard, UserRole, setUniversityId } from "@/lib/auth";

function validPassword(pw: string) {
  return pw.length>=8 && /[A-Z]/.test(pw) && /[0-9]/.test(pw) && /[^A-Za-z0-9]/.test(pw);
}

export default function AcceptInvitePage(){
  const sp = useSearchParams();
  const tokenParam = sp.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string|null>(null);
  const [ok, setOk] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!tokenParam) { setError('Invite expired. Request a new invite.'); return; }
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (!validPassword(password)) { setError('Password must be ≥8, include uppercase, number and symbol'); return; }
    setLoading(true);
    try {
      const res = await fetcher('/auth/accept-invite', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ token: tokenParam, password, otp })
      });
      setToken(res.token);
      if (res?.user?.role) setRole(res.user.role as UserRole);
      setUniversityId(res?.user?.universityId || null);
      setOk(true);
      const target = res?.user?.role ? roleToDashboard(res.user.role as UserRole) : '/dashboard';
      setTimeout(()=> router.replace(target), 800);
    } catch (err:any) {
      setError(err?.message || 'Invite expired. Request a new invite.');
    } finally { setLoading(false); }
  };

  return (
    <main style={{ minHeight:'calc(100vh - 60px)', display:'grid', placeItems:'center', padding: 24 }}>
      <section className="card" style={{ width: 420, padding: 24 }}>
        <h2>Accept Invite</h2>
        <p style={{ color:'#64748b' }}>Set your password to activate your account.</p>
        <form onSubmit={submit} style={{ display:'grid', gap:12 }}>
          <label>New Password
            <input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="••••••••" />
          </label>
          <label>Confirm Password
            <input type="password" value={confirm} onChange={e=>setConfirm(e.target.value)} placeholder="••••••••" />
          </label>
          <label>TOTP (if required)
            <input value={otp} onChange={e=>setOtp(e.target.value)} placeholder="123456" />
          </label>
          <button type="submit" disabled={loading || !tokenParam}>{loading ? '…' : 'Activate Account'}</button>
          {error && <div role="alert" style={{ color:'#b91c1c' }}>{error}</div>}
          {ok && <div style={{ color:'#16a34a' }}>Account activated. Redirecting…</div>}
        </form>
      </section>
    </main>
  );
}
