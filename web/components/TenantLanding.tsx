"use client";
import React, { useMemo } from "react";
import HeroCarousel from "./HeroCarousel";
import LogoMarquee from "./LogoMarquee";
import Card from "./Card";
import { useI18n } from "@/lib/i18n";

const LOGOS = [
  { src: "/logos/mtun.png", alt: "MTUN" },
  { src: "/logos/uthm.png", alt: "UTHM", href: "https://www.uthm.edu.my/en/" },
  { src: "/logos/utem.png", alt: "UTeM", href: "https://www.utem.edu.my/en/" },
  { src: "/logos/umpsa.png", alt: "UMPSA", href: "https://www.umpsa.edu.my/en" },
  { src: "/logos/unimap.png", alt: "UniMAP", href: "https://www.unimap.edu.my/" },
];

export type TenantLandingData = {
  university: {
    id: string;
    name: string;
    shortCode?: string | null;
    logoUrl?: string | null;
    deanName?: string | null;
    deanEmail?: string | null;
    phone?: string | null;
    address?: string | null;
  };
  kpis: {
    staffCount: number;
    industriesCount: number;
    openIssues: number;
    meetingsUpcoming: number;
    documentsCount: number;
    activitiesCount: number;
  };
  staff: { id: string; name: string; position?: string | null; department?: string | null; email?: string | null }[];
  industries: { id: string; name: string; sector?: string | null; website?: string | null }[];
  meetings: { id: string; title: string; date?: string | null; published: boolean; industry?: { name?: string | null } | null }[];
  issues: { id: string; title: string; status: string; severity: string; updatedAt?: string | null }[];
  documents: { id: string; originalName: string; type: string; createdAt: string; url: string }[];
  activities: { id: string; type: string; date: string; company?: { name?: string | null } | null }[];
  audit: { id: string; actorRole?: string | null; action: string; entity?: string | null; entityId?: string | null; createdAt: string }[];
};

type Props = {
  data: TenantLandingData;
  modulePrefix?: "u" | "d";
};

const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} style={{ maxWidth: 1200, margin: "0 auto", padding: "40px 16px" }}>
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 16 }}>
      <h2 style={{ margin: 0, color: "#0A66C2" }}>{title}</h2>
    </div>
    {children}
  </section>
);

const List = ({ children }: { children: React.ReactNode }) => (
  <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: 12 }}>{children}</ul>
);

export default function TenantLanding({ data, modulePrefix = "u" }: Props) {
  const { t, fDate, fNumber } = useI18n();
  const slides = useMemo(() => {
    const uniLabel = data.university.shortCode || data.university.name;
    return [
      {
        video: { provider: "youtube" as const, id: "kZRJ7Ex4K_s", start: 0 },
        title: `${uniLabel} • ${t("tenant_portal_headline")}`,
        subtitle: t("tenant_portal_subtitle"),
        ctas: [{ href: "#tenant-snapshot", label: t("tenant_snapshot") }],
      },
      {
        video: { provider: "youtube" as const, id: "DjT7kt4TWNU", start: 35 },
        title: t("tenant_people_section"),
        subtitle: `${t("staff")} · ${t("industries")} · ${t("meetings")}`,
        ctas: [{ href: "#tenant-people", label: t("tenant_people_section") }],
      },
      {
        video: { provider: "youtube" as const, id: "k1Y7BZLEgzc", start: 32 },
        title: t("tenant_operations_section"),
        subtitle: `${t("issues")} · ${t("documents")} · ${t("reports")}`,
        ctas: [{ href: "#tenant-ops", label: t("tenant_operations_section") }],
      },
    ];
  }, [data.university.name, data.university.shortCode, t]);

  const moduleLinks = {
    staff: modulePrefix === "d" ? "/d/staff" : "/u/staff",
    industries: modulePrefix === "d" ? "/d/industries" : "/u/industries",
    meetings: modulePrefix === "d" ? "/d/meetings" : "/u/meetings",
    issues: modulePrefix === "d" ? "/d/issues" : "/u/issues",
    documents: modulePrefix === "d" ? "/d/uploads" : "/u/documents",
  };

  const empty = <p style={{ color: "#94a3b8", fontSize: 14 }}>{t("tenant_empty_state")}</p>;

  return (
    <div style={{ background: "#fff", borderRadius: 16, overflow: "hidden", border: "1px solid var(--border)" }}>
      <HeroCarousel slides={slides} interval={12000} />
      <div style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <LogoMarquee logos={LOGOS} />
      </div>
      <Section id="tenant-snapshot" title={t("tenant_snapshot")}>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
          {[
            { label: t("staff"), value: data.kpis.staffCount, href: moduleLinks.staff },
            { label: t("industries"), value: data.kpis.industriesCount, href: moduleLinks.industries },
            { label: t("issues"), value: data.kpis.openIssues, href: moduleLinks.issues },
            { label: t("meetings"), value: data.kpis.meetingsUpcoming, href: moduleLinks.meetings },
            { label: t("documents"), value: data.kpis.documentsCount, href: moduleLinks.documents },
            { label: t("tenant_notifications_heading"), value: data.kpis.activitiesCount },
          ].map((item) => (
            <Card key={item.label} title={item.label}>
              <div style={{ fontSize: 32, fontWeight: 700 }}>{fNumber(item.value)}</div>
              {item.href && (
                <a href={item.href}>
                  <button style={{ marginTop: 8 }}>{t("tenant_view_module")}</button>
                </a>
              )}
            </Card>
          ))}
        </div>
      </Section>

      <Section id="tenant-people" title={t("tenant_people_section")}>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))" }}>
          <Card title={t("tenant_staff_heading")} cta={<a href={moduleLinks.staff}>{t("tenant_view_all")}</a>}>
            {data.staff.length === 0 ? (
              empty
            ) : (
              <List>
                {data.staff.map((member) => (
                  <li key={member.id} style={{ display: "grid", gap: 4 }}>
                    <strong>{member.name}</strong>
                    <span style={{ color: "#64748b", fontSize: 13 }}>
                      {[member.position, member.department].filter(Boolean).join(" • ")}
                    </span>
                    {member.email && <span style={{ color: "#94a3b8", fontSize: 12 }}>{member.email}</span>}
                  </li>
                ))}
              </List>
            )}
          </Card>
          <Card title={t("tenant_industries_heading")} cta={<a href={moduleLinks.industries}>{t("tenant_view_all")}</a>}>
            {data.industries.length === 0 ? (
              empty
            ) : (
              <List>
                {data.industries.map((partner) => (
                  <li key={partner.id}>
                    <div style={{ fontWeight: 600 }}>{partner.name}</div>
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      {partner.sector || t("industries")}
                      {partner.website && (
                        <>
                          {" "}
                          ·{" "}
                          <a href={partner.website} target="_blank" rel="noreferrer">
                            {partner.website.replace(/^https?:\/\//, "")}
                          </a>
                        </>
                      )}
                    </div>
                  </li>
                ))}
              </List>
            )}
          </Card>
        </div>
      </Section>

      <Section id="tenant-ops" title={t("tenant_operations_section")}>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          <Card title={t("tenant_meetings_heading")} cta={<a href={moduleLinks.meetings}>{t("tenant_view_all")}</a>}>
            {data.meetings.length === 0 ? (
              empty
            ) : (
              <List>
                {data.meetings.map((meeting) => (
                  <li key={meeting.id} style={{ display: "grid", gap: 2 }}>
                    <strong>{meeting.title}</strong>
                    <span style={{ color: "#64748b", fontSize: 13 }}>
                      {meeting.date ? fDate(meeting.date) : "—"} {meeting.industry?.name ? `• ${meeting.industry.name}` : ""}
                    </span>
                    {!meeting.published && <span style={{ color: "#b45309", fontSize: 12 }}>{t("unpublished")}</span>}
                  </li>
                ))}
              </List>
            )}
          </Card>
          <Card title={t("tenant_issues_heading")} cta={<a href={moduleLinks.issues}>{t("tenant_view_all")}</a>}>
            {data.issues.length === 0 ? (
              empty
            ) : (
              <List>
                {data.issues.map((issue) => (
                  <li key={issue.id} style={{ display: "flex", flexDirection: "column" }}>
                    <strong>{issue.title}</strong>
                    <span style={{ fontSize: 13, color: "#64748b" }}>
                      {issue.status} · {issue.severity}
                      {issue.updatedAt ? ` · ${fDate(issue.updatedAt)}` : ""}
                    </span>
                  </li>
                ))}
              </List>
            )}
          </Card>
        </div>
      </Section>

      <Section id="tenant-knowledge" title={t("tenant_knowledge_section")}>
        <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))" }}>
          <Card title={t("tenant_documents_heading")} cta={<a href={moduleLinks.documents}>{t("tenant_view_all")}</a>}>
            {data.documents.length === 0 ? (
              empty
            ) : (
              <List>
                {data.documents.map((doc) => (
                  <li key={doc.id} style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                    <a href={doc.url} target="_blank" rel="noreferrer" style={{ fontWeight: 600 }}>
                      {doc.originalName}
                    </a>
                    <span style={{ color: "#64748b", fontSize: 13 }}>
                      {doc.type} · {fDate(doc.createdAt)}
                    </span>
                  </li>
                ))}
              </List>
            )}
          </Card>
          <Card title={t("tenant_notifications_heading")}>
            {data.activities.length === 0 ? (
              empty
            ) : (
              <List>
                {data.activities.map((activity) => (
                  <li key={activity.id}>
                    <strong>{activity.type}</strong>
                    <span style={{ color: "#64748b", fontSize: 13 }}>
                      {activity.company?.name || t("industries")} · {fDate(activity.date)}
                    </span>
                  </li>
                ))}
              </List>
            )}
          </Card>
          <Card title={t("tenant_audit_heading")}>
            {data.audit.length === 0 ? (
              empty
            ) : (
              <List>
                {data.audit.map((entry) => (
                  <li key={entry.id}>
                    <div style={{ fontWeight: 600 }}>{entry.action}</div>
                    <div style={{ color: "#64748b", fontSize: 13 }}>
                      {entry.entity || "—"} · {entry.actorRole || "—"} · {fDate(entry.createdAt)}
                    </div>
                  </li>
                ))}
              </List>
            )}
          </Card>
        </div>
      </Section>
    </div>
  );
}
