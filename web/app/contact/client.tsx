"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

export default function ContactClient(){
  const { t } = useI18n();
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero
        title={t('contact_title') || t('contact')}
        subtitle={t('contact_subtitle') || 'Reach out to the MTUN Secretariat.'}
        ctas={[{ href:'#form', label:t('send_message') || 'Send' }]}
        image={{ src:'/images/hero-contact.svg', alt:'Contact illustration' }}
      />
      <PublicSection id="form" title={t('send_message') || 'Send us a message'}>
        <form method="post" action="/api/contact" style={{ display:'grid', gap: 12, maxWidth: 520 }}>
          <label> {t('name')}*<input required name="name" aria-required="true" /></label>
          <label> {t('email')}*<input type="email" required name="email" aria-required="true" /></label>
          <label> {t('message') || 'Message'}*<textarea required name="message" aria-required="true" rows={5}></textarea></label>
          <input type="hidden" name="g-recaptcha-response" value="" />
          <button type="submit">{t('send_message') || 'Send'}</button>
        </form>
      </PublicSection>
      <PublicSection id="address" title={t('secretariat') || 'Secretariat'}>
        <p style={{ color:'#475569' }}>Malaysian Technical University Network (MTUN)</p>
        <p style={{ color:'#475569' }}>Email: info@mtun.local</p>
      </PublicSection>
    </div>
  );
}

