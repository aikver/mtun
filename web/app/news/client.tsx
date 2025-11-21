"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function NewsClient(){
  const { t } = useI18n();
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero
        title={t('news') + ' & ' + (t('announcements') || 'Announcements')}
        subtitle={t('news_subtitle') || 'Latest updates from MTUN and member universities.'}
        ctas={[{ href:'#all', label:t('view_all') }]}
        image={{ src:'/images/hero-news.svg', alt:'News & announcements' }}
      />
      <PublicSection id="all" title={t('latest') || 'Latest'}>
        <ul>
          {[1,2,3,4].map(i => (<li key={i}><a href="#">MTUN announces initiative #{i}</a></li>))}
        </ul>
      </PublicSection>
      <PublicSection id="categories" title={t('categories') || 'Categories'}>
        <div style={{ display:'flex', gap:8, flexWrap:'wrap' }}>
          {['Programmes','Events','MoUs','Research'].map(c=> <a key={c} href="#"><button>{c}</button></a>)}
        </div>
      </PublicSection>
    </div>
  );
}

