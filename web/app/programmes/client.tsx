"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function ProgrammesClient(){
  const { t } = useI18n();
  const cards = [
    { t:'Work-Based Learning (WBL)', d:t('prog_wbl') || 'Co-designed curricula with industry for hands-on skills.' },
    { t:'Teaching Factory', d:t('prog_tf') || 'Factory-like learning experiences bridging lab and production.' },
    { t:'B. Tech', d:t('prog_btech') || 'Applied bachelor programmes with strong practical components.' },
    { t:'Research & Innovation', d:t('prog_research') || 'Applied research solving real industry problems.' },
  ];
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero title={t('programmes_title') || 'Programmes & Initiatives'} subtitle={t('programmes_subtitle') || ''} image={{ src:'/images/hero-programmes.svg', alt:'Programmes illustration' }} />
      <PublicSection id="catalog" title={t('catalogue') || 'Catalogue'}>
        <div style={{ display:'grid', gap: 16, gridTemplateColumns:'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {cards.map((c) => (
            <div key={c.t} className="card">
              <h4>{c.t}</h4>
              <p style={{ color:'#475569' }}>{c.d}</p>
              <a href="#"><button>{t('learn_more') || 'Learn more'}</button></a>
            </div>
          ))}
        </div>
      </PublicSection>
    </div>
  );
}

