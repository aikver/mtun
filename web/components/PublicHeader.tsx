"use client";
import Image from "next/image";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";

export default function PublicHeader() {
  const { lang, setLanguage, t } = useI18n();
  return (
    <header style={{ position:'sticky', top:0, zIndex:100, backdropFilter:'blur(8px)', background:'#fff', borderBottom:'1px solid #e5e7eb' }}>
      <div style={{ maxWidth:1440, margin:'0 auto', padding:'10px 16px', display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <Image src="/mtun-logo.svg" alt="MTUN" width={120} height={32} priority />
          <nav style={{ display:'flex', gap:12, flexWrap:'wrap' }}>
            <Link href="/about">{t('about')}</Link>
            <Link href="/members">{t('members')}</Link>
            <Link href="/programmes">{t('programmes')}</Link>
            <Link href="/news">{t('news')}</Link>
            <Link href="/collaborations">{t('collaborations')}</Link>
            <Link href="/faq">{t('faq')}</Link>
            <Link href="/contact">{t('contact')}</Link>
            <Link href="/architecture">Architecture</Link>
          </nav>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:12 }}>
          <select aria-label={t('language')} value={lang} onChange={(e)=>setLanguage(e.target.value as any)}>
            <option>EN</option>
            <option>BM</option>
            <option>TH</option>
          </select>
          <Link href="/login"><button>{t('sign_in')}</button></Link>
        </div>
      </div>
    </header>
  );
}
