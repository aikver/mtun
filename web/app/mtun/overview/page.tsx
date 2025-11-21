"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode, CSSProperties } from "react";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import PageHeader from "@/components/PageHeader";
import Card from "@/components/Card";
import HeroCarousel from "@/components/HeroCarousel";
import LogoMarquee from "@/components/LogoMarquee";
import Accordion from "@/components/Accordion";
import ModuleCarousel from "@/components/ModuleCarousel";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type University = { id: string; name: string; shortCode?: string | null };

type WithUniversity = {
  university?: University | null;
};

type StaffCategory = "EXECUTIVE" | "STAFF";

type StaffMember = WithUniversity & {
  id: string;
  name: string;
  titlePrefix?: string | null;
  position?: string | null;
  department?: string | null;
  email?: string | null;
  phone?: string | null;
  photoUrl?: string | null;
   category?: StaffCategory | null;
};

type IndustryEntry = WithUniversity & {
  id: string;
  name: string;
};

type MeetingEntry = WithUniversity & {
  id: string;
  title: string;
  date?: string | null;
  notes?: string | null;
};

type IssueEntry = WithUniversity & {
  id: string;
  title: string;
  status: string;
  severity: string;
};

type DocumentEntry = WithUniversity & {
  id: string;
  title: string;
  type?: string | null;
  createdAt?: string | null;
};

type ActivityEntry = WithUniversity & {
  id: string;
  type: string;
  date?: string | null;
  company?: { id: string; name: string } | null;
};

type Modules = {
  staff: StaffMember[];
  industries: IndustryEntry[];
  meetings: MeetingEntry[];
  issues: IssueEntry[];
  documents: DocumentEntry[];
  activities: ActivityEntry[];
};

type Overview = {
  scope: string;
  scopeLabel: string;
  universitiesCount: number;
  staffCount: number;
  industriesCount: number;
  meetingsCount: number;
  issuesCount: number;
  meetingsByUniversity: { universityId: string; label: string; count: number }[];
  canSelectUniversity: boolean;
  modules: Modules;
};

const EMPTY_MODULES: Modules = {
  staff: [],
  industries: [],
  meetings: [],
  issues: [],
  documents: [],
  activities: [],
};

const moduleImageFallbacks = {
  activities: "/images/hero-news.svg",
  documents: "/images/hero-programmes.svg",
  meetings: "/images/hero-members.svg",
  industries: "/images/hero-collab.svg",
  issues: "/images/hero-faq.svg",
} as const;

type ModuleImageKey = keyof typeof moduleImageFallbacks;

type StaffCategoryKey = "executive" | "staff";

const staffCategoryOrder: StaffCategoryKey[] = ["executive", "staff"];

const managementRolePattern =
  /(dean|director|rector|president|chancellor|pro-?vice|chief|chair|ketua|naib|อธิการบดี|รองอธิการ|คณบดี|ผู้บริหาร)/i;
const leadershipSupportPattern = /(assistant|associate|deputy|coordinator|secretary|lead|head|pengarah|penolong|tim\.?|ผู้ช่วย|รอง|หัวหน้า)/i;

const detectStaffCategory = (member: StaffMember): StaffCategoryKey => {
  if (member.category === "EXECUTIVE") return "executive";
  if (member.category === "STAFF") return "staff";
  const position = member.position || "";
  if (managementRolePattern.test(position) || leadershipSupportPattern.test(position)) return "executive";
  return "staff";
};

const createStaffCategoryBuckets = () =>
  staffCategoryOrder.reduce(
    (acc, key) => {
      acc[key] = [];
      return acc;
    },
    {} as Record<StaffCategoryKey, StaffMember[]>
  );

const avatarStyle: CSSProperties = {
  width: 56,
  height: 56,
  borderRadius: "50%",
  background: "#0A66C2",
  color: "#fff",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: 600,
  fontSize: 20,
};

const photoStyle: CSSProperties = {
  width: 72,
  height: 72,
  borderRadius: 16,
  objectFit: "cover",
  border: "1px solid #e2e8f0",
};

const cardSurfaceStyle: CSSProperties = {
  background: "#fff",
  borderRadius: 20,
  boxShadow: "0 12px 24px rgba(15,23,42,0.08)",
  padding: 18,
  minHeight: 260,
  display: "grid",
  gap: 12,
};

const cardMediaWrapperStyle: CSSProperties = {
  width: "100%",
  height: 160,
  borderRadius: 16,
  overflow: "hidden",
  background: "#e2e8f0",
};

const cardMediaImgStyle: CSSProperties = {
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

const staffProfileCardStyle: CSSProperties = {
  display: "flex",
  gap: 18,
  padding: "10px 0",
  borderBottom: "1px solid #e2e8f0",
  alignItems: "center",
};

const staffPhotoFrameStyle: CSSProperties = {
  width: 120,
  height: 140,
  borderRadius: 24,
  overflow: "hidden",
  background: "#e2e8f0",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
};

const staffContactRowStyle: CSSProperties = {
  display: "grid",
  gap: 6,
  fontSize: 14,
  color: "#0f172a",
};

const gradientPalette = [
  "linear-gradient(135deg, #dbeafe, #fff)",
  "linear-gradient(135deg, #fef3c7, #fff)",
  "linear-gradient(135deg, #fee2e2, #fff)",
  "linear-gradient(135deg, #ede9fe, #fff)",
];

const severityColors: Record<string, string> = {
  HIGH: "#dc2626",
  MEDIUM: "#f97316",
  LOW: "#16a34a",
};

const logos = [
  { src: "/logos/mtun.png", alt: "MTUN" },
  { src: "/logos/uthm.png", alt: "UTHM", href: "https://www.uthm.edu.my/en/" },
  { src: "/logos/utem.png", alt: "UTeM", href: "https://www.utem.edu.my/en/" },
  { src: "/logos/umpsa.png", alt: "UMPSA", href: "https://www.umpsa.edu.my/en" },
  { src: "/logos/unimap.png", alt: "UniMAP", href: "https://www.unimap.edu.my/" },
];

function Section({
  id,
  title,
  action,
  children,
}: {
  id: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section id={id} style={{ maxWidth: 1200, margin: "0 auto", padding: "32px 16px" }}>
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <h2 style={{ color: "#0A66C2", margin: 0 }}>{title}</h2>
        {action && <div style={{ marginTop: 8 }}>{action}</div>}
      </div>
      <div>{children}</div>
    </section>
  );
}

export default function MtunOverviewPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [loading, setLoading] = useState(true);
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState("");
  const { t, fNumber, fDate } = useI18n();
  const universitiesLoaded = useRef(false);

  const onChangeUniversity = (value: string) => {
    setSelectedUniversity(value);
  };

  useEffect(() => {
    let isActive = true;
    setLoading(true);

    (async () => {
      try {
        const qs = selectedUniversity ? `?universityId=${encodeURIComponent(selectedUniversity)}` : "";
        const res: Overview = await fetcher(`/reports/mtun-overview${qs}`);
        if (!isActive) return;
        setData(res);

        if (res.canSelectUniversity && !universitiesLoaded.current) {
          universitiesLoaded.current = true;
          try {
            const list: University[] = await fetcher("/universities");
            if (!isActive) return;
            setUniversities(list);
          } catch (err) {
            console.error(err);
            universitiesLoaded.current = false;
          }
        }
      } catch (err) {
        if (isActive) console.error(err);
      } finally {
        if (isActive) setLoading(false);
      }
    })();

    return () => {
      isActive = false;
    };
  }, [selectedUniversity]);

  const scopeLabel = useMemo(() => {
    if (!data) return "";
    return data.scope === "MTUN" ? t("mtun_all_option") : data.scopeLabel;
  }, [data, t]);
  const meetingsByUniversity = data?.meetingsByUniversity ?? [];
  const modulesData = data?.modules ?? EMPTY_MODULES;
  const { staff, industries, meetings, issues, documents, activities } = modulesData;
  const staffCategoryLabels = useMemo(
    () => ({
      executive: t("staff_category_management"),
      staff: t("staff_category_staff"),
    }),
    [t]
  );

  const staffHierarchy = useMemo(() => {
    if (staff.length === 0) return [];
    const map = new Map<
      string,
      {
        id: string;
        label: string;
        categories: Record<StaffCategoryKey, StaffMember[]>;
      }
    >();
    staff.forEach((member) => {
      const uni = member.university;
      const key = uni?.id || "mtun";
      const label = uni?.shortCode || uni?.name || t("mtun_all_option");
      if (!map.has(key)) {
        map.set(key, { id: key, label, categories: createStaffCategoryBuckets() });
      }
      const bucket = detectStaffCategory(member);
      map.get(key)!.categories[bucket].push(member);
    });
    return Array.from(map.values()).map((group) => ({
      id: group.id,
      label: group.label,
      categories: staffCategoryOrder
        .map((key) => ({ id: key, label: staffCategoryLabels[key], members: group.categories[key] }))
        .filter((category) => category.members.length > 0),
    }));
  }, [staff, t, staffCategoryLabels]);

  const uploadsBase = useMemo(() => {
    const env =
      process.env.NEXT_PUBLIC_FILE_BASE_URL ||
      process.env.NEXT_PUBLIC_API_URL?.replace(/\/api$/, "");
    if (env) return env.replace(/\/$/, "");
    if (typeof window !== "undefined") return window.location.origin;
    return "";
  }, []);

  const resolvePhotoUrl = useCallback(
    (url?: string | null) => {
      if (!url) return null;
      if (/^https?:\/\//i.test(url)) return url;
      if (!uploadsBase) return url;
      const normalized = url.startsWith("/")
        ? url
        : url.startsWith("uploads/")
        ? `/${url}`
        : `/uploads/${url}`;
      return `${uploadsBase}${normalized}`;
    },
    [uploadsBase]
  );

  const CardImage = ({ src, alt, fallback }: { src?: string | null; alt: string; fallback: ModuleImageKey }) => {
    const imageSrc = src || moduleImageFallbacks[fallback];
    return (
      <div style={cardMediaWrapperStyle}>
        <img src={imageSrc} alt={alt} style={cardMediaImgStyle} loading="lazy" />
      </div>
    );
  };

  const getInitials = (name?: string | null) => {
    if (!name) return "MT";
    const parts = name
      .split(" ")
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "");
    return parts.join("") || "MT";
  };

  const renderActivityCard = (activity: ActivityEntry, _index: number) => ({
    href: `/mtun/news/${activity.id}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="activities" alt={activity.type} />
        <div>
          <p style={{ margin: "12px 0 4px 0", color: "#94a3b8", fontSize: 13 }}>
            {activity.date ? fDate(activity.date) : "-"}
          </p>
          <h3 style={{ margin: 0 }}>{activity.type}</h3>
        </div>
      </article>
    ),
  });

  const renderDocumentCard = (doc: DocumentEntry) => ({
    href: `/mtun/documents/${doc.id}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="documents" alt={doc.title} />
        <div style={{ fontSize: 13, color: "#94a3b8" }}>
          {doc.university ? doc.university.shortCode || doc.university.name : t("mtun_all_option")}
        </div>
        <h3 style={{ margin: 0 }}>{doc.title}</h3>
        <p style={{ margin: 0, color: "#475569" }}>{doc.type || t("documents")}</p>
        <span style={{ fontSize: 12, color: "#94a3b8" }}>{doc.createdAt ? fDate(doc.createdAt) : "-"}</span>
      </article>
    ),
  });

  const renderMeetingCard = (meeting: MeetingEntry) => ({
    href: `/mtun/meetings/${meeting.id}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="meetings" alt={meeting.title} />
        <div style={{ fontSize: 13, color: "#94a3b8" }}>
          {meeting.university ? meeting.university.shortCode || meeting.university.name : t("mtun_all_option")}
        </div>
        <h3 style={{ margin: 0 }}>{meeting.title}</h3>
        {meeting.notes && <p style={{ margin: "0 0 4px 0", color: "#475569" }}>{meeting.notes}</p>}
        <span style={{ fontSize: 12, color: "#94a3b8" }}>{meeting.date ? fDate(meeting.date) : "-"}</span>
      </article>
    ),
  });

  const renderIssueCard = (issue: IssueEntry) => ({
    href: `/mtun/issues/${issue.id}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="issues" alt={issue.title} />
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span
            style={{
              padding: "4px 10px",
              borderRadius: 999,
              background: `${severityColors[issue.severity] || "#475569"}20`,
              color: severityColors[issue.severity] || "#475569",
              fontSize: 12,
              fontWeight: 600,
            }}
          >
            {issue.severity}
          </span>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>{issue.status}</span>
        </div>
        <h3 style={{ margin: "4px 0 0 0" }}>{issue.title}</h3>
        <p style={{ margin: 0, color: "#94a3b8", fontSize: 13 }}>
          {issue.university ? issue.university.shortCode || issue.university.name : t("mtun_all_option")}
        </p>
      </article>
    ),
  });

  const renderIndustryCard = (industry: IndustryEntry) => ({
    href: `/mtun/industries/${industry.id}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="industries" alt={industry.name} />
        <div style={{ fontSize: 13, color: "#94a3b8" }}>{t("mtun_industries_desc")}</div>
        <h3 style={{ margin: "8px 0" }}>{industry.name}</h3>
        <p style={{ margin: 0, color: "#475569" }}>
          {t("mtun_contribution_label")}: {industry.university ? industry.university.shortCode || industry.university.name : t("mtun_all_option")}
        </p>
      </article>
    ),
  });

  const renderStaffProfile = (member: StaffMember, isLast: boolean) => {
    const photoSrc = resolvePhotoUrl(member.photoUrl);
    const contacts = [
      member.phone ? { label: t("contact_phone"), value: member.phone } : null,
      member.email ? { label: t("email"), value: member.email } : null,
    ].filter(Boolean) as { label: string; value: string }[];
    const style: CSSProperties = {
      ...staffProfileCardStyle,
      borderBottom: isLast ? "none" : staffProfileCardStyle.borderBottom,
      padding: isLast ? "10px 0 0 0" : staffProfileCardStyle.padding,
    };
    const displayName = member.titlePrefix ? `${member.titlePrefix} ${member.name}` : member.name;
    return (
      <article style={style}>
        <div style={staffPhotoFrameStyle}>
          {photoSrc ? (
            <img src={photoSrc} alt={member.name} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <div style={{ ...avatarStyle, width: "100%", height: "100%", borderRadius: "inherit", fontSize: 32 }}>{getInitials(member.name)}</div>
          )}
        </div>
        <div style={{ display: "grid", gap: 8, flex: 1 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 18 }}>{displayName}</h3>
            {member.position && <p style={{ margin: "4px 0 0 0", color: "#475569", fontWeight: 500 }}>{member.position}</p>}
            {member.department && <p style={{ margin: "2px 0 0 0", color: "#94a3b8" }}>{member.department}</p>}
          </div>
          {contacts.length > 0 && (
            <div style={staffContactRowStyle}>
              {contacts.map((item) => (
                <div key={`${member.id}-${item.label}`} style={{ display: "flex", gap: 6 }}>
                  <strong>{item.label}:</strong>
                  <span>{item.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </article>
    );
  };

  const carouselSections = [
    {
      id: "industries-slider",
      title: t("industries"),
      description: t("mtun_industries_slider_desc"),
      items: industries,
      renderItem: renderIndustryCard,
    },
    {
      id: "issues-slider",
      title: t("issues"),
      description: t("mtun_issues_slider_desc"),
      items: issues,
      renderItem: renderIssueCard,
    },
    {
      id: "meetings-slider",
      title: t("meetings"),
      description: t("mtun_meetings_slider_desc"),
      items: meetings,
      renderItem: renderMeetingCard,
    },
    {
      id: "documents-slider",
      title: t("documents"),
      description: t("mtun_documents_slider_desc"),
      items: documents,
      renderItem: renderDocumentCard,
    },
    {
      id: "activities-slider",
      title: t("activities_tab"),
      description: t("mtun_activities_desc"),
      items: activities,
      renderItem: renderActivityCard,
    },
  ];

  return (
    <RoleGate allowed={["SUPER_ADMIN", "DEAN", "DATA_ENTRY", "VIEWER"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader
            title={t("mtun_overview")}
            subtitle={t("mtun_overview_subtitle")}
            actions={
              data?.canSelectUniversity ? (
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <label style={{ display: "flex", flexDirection: "column", fontSize: 12 }}>
                    {t("mtun_select_university")}
                    <select value={selectedUniversity} onChange={(e) => onChangeUniversity(e.target.value)} style={{ minWidth: 180 }}>
                      <option value="">{t("mtun_all_option")}</option>
                      {universities.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.shortCode || u.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              ) : null
            }
          />

          {loading && <p>{t("loading")}</p>}

          {!loading && data && (
            <div style={{ background: "#fff", borderRadius: 16, border: "1px solid var(--border)", overflow: "hidden" }}>
              <div style={{ padding: "12px 16px", borderBottom: "1px solid #e2e8f0", fontSize: 14, color: "#475569" }}>
                {t("mtun_scope_label")}: <strong>{scopeLabel}</strong>
              </div>
              <HeroCarousel
                slides={[
                  {
                    video: { provider: "youtube", id: "kZRJ7Ex4K_s", start: 0 },
                    title: t("mtun_hero_title"),
                    subtitle: t("mtun_hero_subtitle"),
                    ctas: [{ href: "#stats", label: t("mtun_stats_title") }, { href: "#staff", label: t("staff") }],
                  },
                  {
                    video: { provider: "youtube", id: "DjT7kt4TWNU", start: 35 },
                    title: t("mtun_hero_programmes"),
                    subtitle: t("mtun_hero_programmes_subtitle"),
                    ctas: [{ href: "#meetings-slider", label: t("meetings") }, { href: "#distribution", label: t("mtun_meetings_distribution") }],
                  },
                ]}
              />
              <div style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
                <LogoMarquee logos={logos} />
              </div>

              <Section id="stats" title={t("mtun_stats_title")}>
                <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))" }}>
                  <Card title={t("universities")}>
                    <strong>{fNumber(data.universitiesCount)}</strong>
                  </Card>
                  <Card title={t("staff")}>
                    <strong>{fNumber(data.staffCount)}</strong>
                  </Card>
                  <Card title={t("industries")}>
                    <strong>{fNumber(data.industriesCount)}</strong>
                  </Card>
                  <Card title={t("mtun_meetings_shared")}>
                    <strong>{fNumber(data.meetingsCount)}</strong>
                  </Card>
                  <Card title={t("mtun_issues_shared")}>
                    <strong>{fNumber(data.issuesCount)}</strong>
                  </Card>
                </div>
              </Section>

              <Section id="staff" title={t("mtun_staff_combined_title")}>
                <p style={{ color: "#475569", marginBottom: 16 }}>{t("mtun_staff_desc")}</p>
                {staffHierarchy.length === 0 ? (
                  <p>{t("no_items")}</p>
                ) : (
                  <Accordion
                    items={staffHierarchy.map((group) => ({
                      id: `staff-${group.id}`,
                      title: group.label,
                      content: (
                        <div style={{ display: "grid", gap: 12 }}>
                          {group.categories.map((category) => (
                            <div key={`${group.id}-${category.id}`} style={{ display: "grid", gap: 6 }}>
                              <h4 style={{ margin: "8px 0 4px 0", color: "#0f172a" }}>{category.label}</h4>
                              <div style={{ display: "grid" }}>
                                {category.members.map((member, idx) => {
                                  const isLast = idx === category.members.length - 1;
                                  return (
                                    <Link key={member.id} href={`/mtun/staff/${member.id}`} style={{ textDecoration: "none", color: "inherit" }}>
                                      {renderStaffProfile(member, isLast)}
                                    </Link>
                                  );
                                })}
                              </div>
                            </div>
                          ))}
                        </div>
                      ),
                    }))}
                  />
                )}
              </Section>

              {carouselSections.map((section) => (
                <ModuleCarousel
                  key={section.id}
                  id={section.id}
                  title={section.title}
                  description={section.description}
                  items={section.items}
                  emptyText={t("no_items")}
                  renderItem={section.renderItem}
                />
              ))}

              <Section id="distribution" title={t("mtun_meetings_distribution")}>
                {meetingsByUniversity.length === 0 ? (
                  <p>{t("no_items")}</p>
                ) : (
                  <div style={{ display: "grid", gap: 8 }}>
                    {meetingsByUniversity.map((row) => (
                      <div
                        key={row.universityId}
                        style={{ display: "flex", justifyContent: "space-between", border: "1px solid #e2e8f0", padding: "12px 16px", borderRadius: 12 }}
                      >
                        <span>{row.label}</span>
                        <strong>{fNumber(row.count)}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </Section>
            </div>
          )}
        </div>
      </main>
    </RoleGate>
  );
}
