"use client";
import React, { createContext, useContext, useEffect, useState } from 'react';

type Tenant = 'MTUN' | 'UTHM' | 'UTeM' | 'UMPSA' | 'UniMAP';

type ThemeState = {
  tenant: Tenant;
  setTenant: (t: Tenant) => void;
};

const ThemeContext = createContext<ThemeState | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  // Always start with a stable value to avoid SSR/CSR hydration mismatch.
  const [tenant, setTenant] = useState<Tenant>('MTUN');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // Read persisted tenant after mount, then apply
    try {
      const t = window.localStorage.getItem('tenant') as Tenant | null;
      if (t && t !== tenant) setTenant(t);
    } catch {}
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.setAttribute('data-tenant', tenant);
      try { window.localStorage.setItem('tenant', tenant); } catch {}
    }
  }, [tenant]);

  return (
    <ThemeContext.Provider value={{ tenant, setTenant }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider');
  return ctx;
}
