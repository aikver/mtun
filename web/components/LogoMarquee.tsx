"use client";
import React from "react";

type Logo = { src: string; alt: string; href?: string };

export default function LogoMarquee({ logos = [] as Logo[], speed = 30 }: { logos: Logo[]; speed?: number }) {
  const trackStyle: React.CSSProperties = {
    display: 'flex',
    gap: 32,
    alignItems: 'center',
    animation: `marquee ${speed}s linear infinite`,
  };
  const logoStyle: React.CSSProperties = {
    height: 40,
    maxWidth: 140,
    width: "auto",
    objectFit: "contain",
    filter: "grayscale(20%)",
    display: "block",
  };
  return (
    <section aria-label="Partners" style={{ padding: '8px 0', borderTop: '1px solid #e5e7eb', borderBottom: '1px solid #e5e7eb', background:'#fff' }}>
      <div className="container">
        <div className="marquee" style={{ overflow:'hidden', position:'relative' }}>
          <div className="marquee__inner" style={trackStyle}>
            {[...logos, ...logos].map((l, i) => {
              const style = l.alt.toUpperCase().includes("UTHM")
                ? { ...logoStyle, height: 30, maxWidth: 120 }
                : logoStyle;
              return l.href ? (
                <a key={l.src + "-" + i} href={l.href} aria-label={l.alt} style={{ display: "inline-flex", alignItems: "center" }}>
                  <img src={l.src} alt={l.alt} style={style} />
                </a>
              ) : (
                <img key={l.src + "-" + i} src={l.src} alt={l.alt} style={style} />
              );
            })}
          </div>
        </div>
      </div>
      <style>{`
        @keyframes marquee { from { transform: translateX(0); } to { transform: translateX(-50%); } }
        @media (prefers-reduced-motion: reduce) {
          .marquee__inner { animation: none !important; }
        }
        .marquee:hover .marquee__inner { animation-play-state: paused; }
      `}</style>
    </section>
  );
}
