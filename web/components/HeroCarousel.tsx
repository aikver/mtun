"use client";
import React, { useEffect, useState } from 'react';
import { useI18n } from '@/lib/i18n';

type Slide = {
  image?: string;
  video?: { provider: 'youtube'; id: string; start?: number };
  title: string;
  subtitle?: string;
  ctas?: { href: string; label: string }[];
};

export default function HeroCarousel({ slides, interval = 9000 }: { slides: Slide[]; interval?: number }) {
  const { t } = useI18n();
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setIdx((i) => (i + 1) % slides.length), interval);
    return () => clearInterval(id);
  }, [slides.length, interval]);

  const go = (i: number) => setIdx(i % slides.length);

  const slide = slides[idx];
  return (
    <section aria-label="Hero" className="hero-carousel" style={{ position:'relative', overflow:'hidden', borderBottom:'1px solid #e5e7eb' }}>
      {/* Background */}
      <div className="hero-bg" style={{ position:'absolute', inset:0, overflow:'hidden' }}>
        {slide.video ? (
          <div style={{ position:'absolute', top:'50%', left:'50%', width:'120vw', height:'120vh', transform:'translate(-50%, -50%)', pointerEvents:'none' }}>
            <iframe
              title={slide.title}
              src={`https://www.youtube.com/embed/${slide.video.id}?autoplay=1&mute=1&controls=0&loop=1&playlist=${slide.video.id}&rel=0&modestbranding=1&playsinline=1&showinfo=0&start=${slide.video.start || 0}`}
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen={false}
              style={{ width:'100%', height:'100%', border:'none', objectFit:'cover' }}
            />
          </div>
        ) : slide.image ? (
          <img src={slide.image} alt="" aria-hidden style={{ width:'100%', height:'100%', objectFit:'cover', opacity:0.9, transform:'scale(1)', animation:'bgZoom 12s ease-in-out infinite' }} />
        ) : null}
        <div
          style={{
            position:'absolute',
            inset:0,
            background:`
              radial-gradient(circle at center, rgba(0,0,0,0.45), transparent 60%),
              linear-gradient(180deg, rgba(0,0,0,0.55), rgba(0,0,0,0.25))
            `
          }}
        />
      </div>
      {/* Content */}
      <div className="container" style={{ position:'relative', padding:'72px 16px', minHeight: 360, display:'flex', alignItems:'center', justifyContent:'center', textAlign:'center' }}>
        <div className="fade-up" style={{ maxWidth: 820, color:'#fff' }}>
          <h1 style={{ margin:0, fontSize:40, lineHeight:1.1, textShadow:'0 6px 24px rgba(0,0,0,0.75), 0 0 4px rgba(0,0,0,0.8)' }}>
            {slide.title}
          </h1>
          {slide.subtitle && (
            <p style={{ marginTop:12, fontSize:18, color:'#f8fafc', textShadow:'0 4px 18px rgba(0,0,0,0.7), 0 0 3px rgba(0,0,0,0.7)' }}>
              {slide.subtitle}
            </p>
          )}
        {slide.ctas?.length ? (
            <div style={{ display:'flex', gap:12, marginTop:16, flexWrap:'wrap', justifyContent:'center' }}>
              {slide.ctas.map((c) => (
                <a key={c.href} href={c.href}><button>{c.label}</button></a>
              ))}
            </div>
          ) : null}
        </div>
        {/* Dots */}
        <div style={{ position:'absolute', bottom:16, left:'50%', transform:'translateX(-50%)', display:'flex', gap:8 }}>
          {slides.map((_, i) => (
            <button key={i} onClick={() => go(i)} aria-label={`Slide ${i+1}`} style={{ width:10, height:10, borderRadius:6, background: i===idx ? 'var(--accent)' : 'rgba(255,255,255,0.7)', border:'none', padding:0 }} />
          ))}
        </div>
      </div>
      <style>{`
        @keyframes bgZoom { 0%,100%{ transform: scale(1); } 50%{ transform: scale(1.03); } }
      `}</style>
    </section>
  );
}
