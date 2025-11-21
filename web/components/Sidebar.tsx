"use client";
import { getRole } from "@/lib/auth";
import { useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { usePathname } from "next/navigation";

export default function Sidebar() {
  const [role, setRole] = useState<string | null>(null);
  const { t } = useI18n();
  const pathname = usePathname();
  useEffect(() => { setRole(getRole()); }, []);

  const itemStyle: React.CSSProperties = {
    padding: '10px 12px',
    borderRadius: 10,
    color: '#0f172a',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  };
  const activeStyle: React.CSSProperties = {
    ...itemStyle,
    background: 'rgba(10,102,194,0.08)',
    color: '#0A66C2',
    fontWeight: 600,
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  const LinkItem = ({ href, label, icon }: { href: string; label: string; icon?: string }) => (
    <li>
      <a style={isActive(href) ? activeStyle : itemStyle} href={href}>
        {icon} {label}
      </a>
    </li>
  );

  const deanLinks = useMemo(
    () => [
      { href: "/dashboard/dean", label: t("nav_dean_dashboard"), icon: "🏠" },
      { href: "/u/staff", label: t("nav_staff_collab"), icon: "👥" },
      { href: "/u/industries", label: t("industries_monitoring_title"), icon: "🏭" },
      { href: "/u/issues", label: t("nav_industry_issues"), icon: "🚩" },
      { href: "/u/meetings", label: t("nav_meeting_minutes"), icon: "📅" },
      { href: "/u/documents", label: `${t("nav_documents")} / ${t("nav_reports")}`, icon: "📚" },
      { href: "/u/reports", label: t("nav_reports"), icon: "📊" },
    ],
    [t]
  );

  const dataEntryLinks = useMemo(
    () => [
      { href: "/d/home", label: t("nav_my_tasks"), icon: "✅" },
      { href: "/d/staff", label: t("nav_staff_collab"), icon: "👥" },
      { href: "/d/industries", label: t("industries_monitoring_title"), icon: "🏭" },
      { href: "/d/issues", label: t("nav_industry_issues"), icon: "🚩" },
      { href: "/d/meetings", label: t("nav_meeting_drafts"), icon: "📋" },
      { href: "/d/uploads", label: t("nav_documents"), icon: "📤" },
    ],
    [t]
  );

  const adminLinks = useMemo(
    () => [
      { href: "/sa/dashboard", label: t("mtun_overview"), icon: "🌐" },
      { href: "/sa/tenants", label: t("tenants"), icon: "🏢" },
      { href: "/sa/users", label: t("nav_manage_users"), icon: "👥" },
      { href: "/sa/audit", label: t("nav_audit_log"), icon: "🧾" },
      { href: "/sa/settings", label: t("settings"), icon: "⚙️" },
    ],
    [t]
  );
  return (
    <aside style={{
      padding: 12,
      borderRight: '1px solid var(--border)',
      minWidth: 220,
      background: '#fff',
      position: 'sticky',
      top: 72,
      alignSelf: 'flex-start',
      height: 'fit-content'
    }}>
      <div style={{ marginBottom: 8, color: 'var(--muted)', fontSize: 12 }}>
        {t('role_label')}: {role ?? t('guest')}
      </div>
      {role && (
        <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 10px 0', display: 'grid', gap: 6 }}>
          <LinkItem href="/mtun/overview" label={t('mtun_overview')} icon="🌐" />
        </ul>
      )}
      {role === 'SUPER_ADMIN' && (
        <>
          <div style={{ margin: '10px 0 6px', color: '#94a3b8', fontSize: 12 }}>{t('sidebar_super_admin')}</div>
          <ul style={{ listStyle: 'none', padding: 0, display:'grid', gap: 6 }}>
            {adminLinks.map((item) => (
              <LinkItem key={item.href} {...item} />
            ))}
          </ul>
        </>
      )}

      {role === 'DEAN' && (
        <>
          <div style={{ margin: '10px 0 6px', color: '#94a3b8', fontSize: 12 }}>{t('sidebar_dean')}</div>
          <ul style={{ listStyle: 'none', padding: 0, display:'grid', gap: 6 }}>
            {deanLinks.map((item) => (
              <LinkItem key={item.href} {...item} />
            ))}
          </ul>
        </>
      )}

      {role === 'DATA_ENTRY' && (
        <>
          <div style={{ margin: '10px 0 6px', color: '#94a3b8', fontSize: 12 }}>{t('sidebar_data_entry')}</div>
          <ul style={{ listStyle: 'none', padding: 0, display:'grid', gap: 6 }}>
            {dataEntryLinks.map((item) => (
              <LinkItem key={item.href} {...item} />
            ))}
          </ul>
        </>
      )}
    </aside>
  );
}
