"use client";
import LogoutButton from "@/components/LogoutButton";
import { getRole, roleToDashboard } from "@/lib/auth";
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { useTheme } from "@/lib/theme";
import { useI18n } from "@/lib/i18n";

export default function Navbar() {
  const [role, setRole] = useState<string | null>(null);
  const { tenant, setTenant } = useTheme();
  const { t, lang, setLanguage } = useI18n();
  useEffect(() => { setRole(getRole()); }, []);
  const roleHome = useMemo(()=> role ? roleToDashboard(role as any) : '/dashboard', [role]);
  const pathname = usePathname();
  const isPublic = useMemo(() => {
    if (!pathname) return false;
    return [
      '/', '/about', '/members', '/programmes', '/news', '/collaborations', '/faq', '/contact', '/architecture'
    ].some(p => pathname === p);
  }, [pathname]);
  const isAuthPage = useMemo(() => pathname === '/login', [pathname]);
  return (
    <nav style={{
      padding: '10px 16px',
      borderBottom: '1px solid var(--border)',
      background: '#ffffff',
      position: 'sticky',
      top: 0,
      zIndex: 50,
    }}>
      <div className="container" style={{ display:'flex', alignItems:'center', gap:12, justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <a href="/" style={{ fontWeight: 700, letterSpacing: 0.2, color: '#0f172a' }}>MTUN Deans Info</a>
          <div aria-hidden style={{ width:1, height:22, background:'#e5e7eb' }} />
          {!isPublic && !isAuthPage && <a href={roleHome} style={{ color:'#0f172a' }}>{t('dashboard')}</a>}
        </div>
        {/* Search removed as requested */}
        <div style={{ flex:1 }} />
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <select aria-label="Tenant Switcher" value={tenant} onChange={e=>setTenant(e.target.value as any)}>
            <option>MTUN</option>
            <option>UTHM</option>
            <option>UTeM</option>
            <option>UMPSA</option>
            <option>UniMAP</option>
          </select>
          <select aria-label={t('language')} value={lang} onChange={e=>setLanguage(e.target.value as any)}>
            <option>EN</option>
            <option>BM</option>
            <option>TH</option>
          </select>
          <button title="Notifications" aria-label="Notifications" style={{ background:'var(--bg-soft)', color:'#0f172a' }}>🔔</button>
          {(!role || isAuthPage) && <a href="/login" style={{ color:'#0f172a' }}>{t('sign_in')}</a>}
          {role && !isAuthPage && <span style={{ fontSize: 12, color: 'var(--muted)' }}>{t('role_label')}: {role}</span>}
          {role && !isAuthPage && <LogoutButton />}
        </div>
      </div>
      {isPublic && (
        <div className="container public-nav" style={{ display:'flex', gap:16, padding:'8px 0 6px', flexWrap:'wrap' }}>
          <a href="/">{t('home')}</a>
          <a href="/about">{t('about')}</a>
          <a href="/members">{t('members')}</a>
          <a href="/programmes">{t('programmes')}</a>
          <a href="/news">{t('news')}</a>
          <a href="/collaborations">{t('collaborations')}</a>
          <a href="/faq">{t('faq')}</a>
          <a href="/contact">{t('contact')}</a>
        </div>
      )}
    </nav>
  );
}
