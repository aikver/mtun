"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function FaqClient(){
  const { t } = useI18n();
  const faqs = [
    { q: t('faq_q1') || 'What is MTUN?', a: t('faq_a1') || 'A consortium of technical universities focused on applied education and research.' },
    { q: t('faq_q2') || 'How to collaborate?', a: t('faq_a2') || 'Reach out via Contact with your proposal; we will connect you to relevant programmes.' },
    { q: t('faq_q3') || 'What is WBL?', a: t('faq_a3') || 'Work-Based Learning integrates real workplace tasks into curricula with industry supervision.' },
  ];
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero title={t('faq')} subtitle={t('faq_sub') || 'Frequently asked questions about MTUN.'} image={{ src:'/images/hero-faq.svg', alt:'FAQ illustration' }} />
      <PublicSection id="questions" title={t('common_questions') || 'Common questions'}>
        <div style={{ display:'grid', gap:12 }}>
          {faqs.map((item)=> (
            <details key={item.q} className="card" open={false}>
              <summary style={{ cursor:'pointer', fontWeight:600 }}>{item.q}</summary>
              <div style={{ marginTop:8, color:'#475569' }}>{item.a}</div>
            </details>
          ))}
        </div>
      </PublicSection>
    </div>
  );
}

