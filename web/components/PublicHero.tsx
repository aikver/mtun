"use client";
import Image from "next/image";

export default function PublicHero({
  title,
  subtitle,
  ctas = [],
  image,
}: {
  title: string;
  subtitle?: string;
  ctas?: { href: string; label: string }[];
  image?: { src: string; alt: string; width?: number; height?: number };
}) {
  return (
    <section
      aria-label="Hero"
      className="fade-up"
      style={{
        padding: '64px 16px',
        background: 'linear-gradient(180deg, rgba(10,102,194,0.08), rgba(10,102,194,0.02))',
        borderBottom: '1px solid #e5e7eb',
      }}
    >
      <div style={{ maxWidth: 1200, margin: '0 auto', display:'grid', gap:16, gridTemplateColumns: image ? '1.2fr 0.8fr' : '1fr', alignItems:'center' }}>
        <div>
          <h1 style={{ fontSize: 40, margin: 0, color:'#0f172a' }}>{title}</h1>
          {subtitle && (<p style={{ fontSize: 18, maxWidth: 840, color:'#334155', marginTop: 8 }}>{subtitle}</p>)}
          {ctas?.length ? (
            <div style={{ display:'flex', gap: 12, flexWrap:'wrap', marginTop: 12 }}>
              {ctas.map((c)=> (
                <a key={c.href} href={c.href}><button>{c.label}</button></a>
              ))}
            </div>
          ) : null}
        </div>
        {image && (
          <div className="fade-up" style={{ display:'flex', justifyContent:'center' }}>
            {image.src.endsWith('.svg') ? (
              <img src={image.src} alt={image.alt} style={{ width: image.width ? image.width : 420, height: 'auto', maxWidth:'100%' }} />
            ) : (
              <Image src={image.src} alt={image.alt} width={image.width||420} height={image.height||160} />
            )}
          </div>
        )}
      </div>
    </section>
  );
}
