"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function AboutClient(){
  const { t } = useI18n();
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero
        title={t('about_title')}
        subtitle={t('about_subtitle')}
        ctas={[{ href:'/members', label:t('see_members') }]}
        image={{ src:'/images/hero-about.svg', alt:'About MTUN' }}
      />
      <PublicSection id="about" title={t('section_about')}>
        <p style={{ color:'#475569' }}>{t('about_body_1')}</p>
        <p style={{ color:'#475569' }}>{t('about_body_2')}</p>
      </PublicSection>
      <PublicSection id="mission" title={t('about_mission_title')}>
        <p style={{ color:'#475569' }}>{t('about_mission_text')}</p>
      </PublicSection>
      <PublicSection id="objectives" title={t('about_objectives_title')}>
        <ul>
          <li>{t('about_obj_1')}</li>
          <li>{t('about_obj_2')}</li>
          <li>{t('about_obj_3')}</li>
        </ul>
      </PublicSection>
    </div>
  );
}

