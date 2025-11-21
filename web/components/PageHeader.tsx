import React from 'react';

export default function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', gap:12, padding:'8px 4px', borderBottom:'1px solid var(--border)' }}>
      <div>
        <h2 style={{ margin:'0 0 4px 0' }}>{title}</h2>
        {subtitle && <div style={{ color:'var(--muted)', fontSize:13 }}>{subtitle}</div>}
      </div>
      {actions && (
        <div style={{ display:'flex', gap:8, alignItems:'center', flexWrap:'wrap' }}>
          {actions}
        </div>
      )}
    </div>
  );
}

