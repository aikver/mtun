import React from 'react';

export default function PublicSection({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="fade-up" style={{ maxWidth: 1200, margin: '0 auto', padding: '48px 16px' }}>
      <h2 style={{ color: '#0f172a', marginBottom: 12, borderBottom:'1px solid #e5e7eb', paddingBottom:8 }}>{title}</h2>
      <div style={{ display:'grid', gap:12 }}>{children}</div>
    </section>
  );
}
