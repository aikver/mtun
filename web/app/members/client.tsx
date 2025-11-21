"use client";
import PublicHero from "@/components/PublicHero";
import PublicSection from "@/components/PublicSection";
import { useI18n } from "@/lib/i18n";

const members = [
  { code:'UTHM', name:'Universiti Tun Hussein Onn Malaysia', state:'Johor', logo:'/logos/uthm.png', href:'https://www.uthm.edu.my/en/' },
  { code:'UTeM', name:'Universiti Teknikal Malaysia Melaka', state:'Melaka', logo:'/logos/utem.png', href:'https://www.utem.edu.my/en/' },
  { code:'UMPSA', name:'Universiti Malaysia Pahang Al-Sultan Abdullah', state:'Pahang', logo:'/logos/umpsa.png', href:'https://www.umpsa.edu.my/en' },
  { code:'UniMAP', name:'Universiti Malaysia Perlis', state:'Perlis', logo:'/logos/unimap.png', href:'https://www.unimap.edu.my/' },
];

export default function MembersClient(){
  const { t } = useI18n();
  return (
    <div style={{ background:'#fff', color:'#0f172a' }}>
      <PublicHero title={t('members_title') || 'Member Universities'} subtitle={t('members_subtitle') || ''} image={{ src:'/images/hero-members.svg', alt:'Member universities' }} />
      <PublicSection id="list" title={t('directory') || 'Directory'}>
        <div style={{ display:'grid', gap:16, gridTemplateColumns:'repeat(auto-fit, minmax(280px,1fr))' }}>
          {members.map(u => (
            <article key={u.code} className="card" aria-label={u.name} style={{ display:'grid', gap:12 }}>
              <div style={{ height:100, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <img src={u.logo} alt={u.code} style={{ maxHeight:90, maxWidth:'90%', objectFit:'contain' }} />
              </div>
              <h4 style={{ marginTop:0 }}>{u.name}</h4>
              <p style={{ color:'#475569' }}>{u.state}</p>
              <a href={u.href} target="_blank" rel="noreferrer" aria-label={`Visit ${u.name}`}>
                <button>{t('visit') || 'Visit'}</button>
              </a>
            </article>
          ))}
        </div>
      </PublicSection>
    </div>
  );
}
