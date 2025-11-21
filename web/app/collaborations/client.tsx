"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function CollaborationsClient(){
  const { t } = useI18n();
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero
        title={t('collaborations')}
        subtitle={t('collab_subtitle') || 'Government, industry and agency partnerships across MTUN.'}
        ctas={[{ href:'/contact', label:t('contact') }]}
        image={{ src:'/images/hero-collab.svg', alt:'Collaborations illustration' }}
      />
      <PublicSection id="partners" title={t('partnership_pillars') || 'Partnership Pillars'}>
        <div style={{ display:'grid', gap: 16, gridTemplateColumns:'repeat(auto-fit, minmax(220px, 1fr))' }}>
          {['Government','Industry','Agencies','International'].map((p)=>(
            <div key={p} className="card">
              <h4>{p}</h4>
              <p style={{ color:'#475569' }}>{t('collab_desc') || 'Strategic programmes and MoUs supporting applied education and research.'}</p>
            </div>
          ))}
        </div>
      </PublicSection>
      <PublicSection id="initiatives" title={t('key_initiatives') || 'Key Initiatives'}>
        <ul>
          <li>{t('wbl_with_partners') || 'Work-Based Learning (WBL) with industry partners'}</li>
          <li>{t('tf_with_companies') || 'Teaching Factory collaboration with manufacturing companies'}</li>
          <li>{t('joint_research') || 'Joint research with national agencies'}</li>
        </ul>
      </PublicSection>
    </div>
  );
}

