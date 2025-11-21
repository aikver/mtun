"use client";
import { useI18n } from "@/lib/i18n";

export default function PublicFooter() {
  const year = new Date().getFullYear();
  const { t } = useI18n();
  return (
    <footer style={{ background:'#0f172a', color:'#e2e8f0', marginTop: 40 }}>
      <div style={{ maxWidth:1440, margin:'0 auto', padding:'24px 16px', display:'grid', gap:16, gridTemplateColumns:'repeat(auto-fit, minmax(220px,1fr))' }}>
        <div>
          <strong>MTUN</strong>
          <p style={{ color:'#94a3b8' }}>Malaysian Technical University Network</p>
        </div>
        <div>
          <div style={{ fontWeight:600 }}>Quick Links</div>
          <ul style={{ listStyle:'none', padding:0, margin:0, lineHeight:1.9 }}>
            <li><a href="/news" style={{ color:'#cbd5e1' }}>{t('news')}</a></li>
            <li><a href="/programmes" style={{ color:'#cbd5e1' }}>{t('programmes')}</a></li>
            <li><a href="/collaborations" style={{ color:'#cbd5e1' }}>{t('collaborations')}</a></li>
            <li><a href="/faq" style={{ color:'#cbd5e1' }}>{t('faq')}</a></li>
            <li><a href="/contact" style={{ color:'#cbd5e1' }}>{t('contact')}</a></li>
          </ul>
        </div>
        <div>
          <div style={{ fontWeight:600 }}>Policies</div>
          <ul style={{ listStyle:'none', padding:0, margin:0, lineHeight:1.9 }}>
            <li><a href="#" style={{ color:'#cbd5e1' }}>Privacy</a></li>
            <li><a href="#" style={{ color:'#cbd5e1' }}>Terms</a></li>
          </ul>
        </div>
      </div>
      <div style={{ borderTop:'1px solid #1e293b', padding:'10px 16px', textAlign:'center', color:'#94a3b8' }}>© {year} MTUN</div>
    </footer>
  );
}
