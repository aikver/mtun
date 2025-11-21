"use client";
import { useEffect, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useI18n } from "@/lib/i18n";
import HeroCarousel from "@/components/HeroCarousel";
import LogoMarquee from "@/components/LogoMarquee";
import ModuleCarousel from "@/components/ModuleCarousel";

type University = {
  id: string;
  name: string;
  shortCode?: string | null;
  address?: string | null;
  logoUrl?: string | null;
  domain?: string | null;
};

type Snapshot = {
  universities: number;
  companies: number;
  activities: number;
  meetings: number;
};

type Activity = {
  id: string;
  type: string;
  date: string;
  activeProject?: string | null;
  status?: string | null;
  university: University;
  company: { id: string; name: string; sector?: string | null };
};

type PublicResources = {
  meetings: { id: string; title: string; date: string; minutes?: string | null; university: University }[];
  documents: { id: string; originalName: string; createdAt: string; type?: string | null; url?: string | null; fileName: string }[];
};

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const cardSurfaceStyle: CSSProperties = {
  background: "#fff",
  borderRadius: 20,
  boxShadow: "0 12px 24px rgba(15,23,42,0.08)",
  padding: 18,
  minHeight: 240,
  display: "grid",
  gap: 12,
};

const cardMediaWrapperStyle: CSSProperties = {
  width: "100%",
  height: 140,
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

const moduleImageFallbacks = {
  activities: "/images/hero-collab.svg",
  meetings: "/images/hero-members.svg",
  documents: "/images/hero-programmes.svg",
} as const;

type ModuleImageKey = keyof typeof moduleImageFallbacks;

const CardImage = ({ fallback, alt }: { fallback: ModuleImageKey; alt: string }) => (
  <div style={cardMediaWrapperStyle}>
    <img src={moduleImageFallbacks[fallback]} alt={alt} style={cardMediaImgStyle} loading="lazy" />
  </div>
);

const Section = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (
  <section id={id} className="py-12 md:py-16">
    <div className="mx-auto max-w-6xl px-4">
      <h2 className="text-2xl font-semibold text-primary mb-6">{title}</h2>
      {children}
    </div>
  </section>
);

export default function PublicHome() {
  const { t } = useI18n();
  const [universities, setUniversities] = useState<University[]>([]);
  const [snapshot, setSnapshot] = useState<Snapshot | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [resources, setResources] = useState<PublicResources | null>(null);
  const [loading, setLoading] = useState(true);
  const serverBase = (apiBase.endsWith("/api") ? apiBase.slice(0, -4) : apiBase).replace(/\/$/, "");

  useEffect(() => {
    const load = async () => {
      try {
        const [uRes, sRes, fRes, rRes] = await Promise.all([
          fetch(`${apiBase}/public/universities`).then((res) => res.json()),
          fetch(`${apiBase}/public/snapshot`).then((res) => res.json()),
          fetch(`${apiBase}/public/featured`).then((res) => res.json()),
          fetch(`${apiBase}/public/resources`).then((res) => res.json()),
        ]);
        setUniversities(uRes || []);
        setSnapshot(sRes);
        setActivities(fRes || []);
        setResources(rRes);
      } catch (err) {
        console.warn("[Public Landing] Failed to load snapshot", err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const moduleCards = [
    { title: "Industry & Activities", desc: "พาร์ทเนอร์อุตสาหกรรมและการติดตามกิจกรรมแบบเรียลไทม์" },
    { title: "Academic Staff", desc: "โปรไฟล์บุคลากรและ CoE สำหรับการผลิตบัณฑิตที่พร้อมทำงาน" },
    { title: "Facilities", desc: "ศูนย์ความเป็นเลิศ ห้องแล็บ และ Teaching Factory สำหรับความร่วมมือ" },
    { title: "Meetings & Minutes", desc: "ข้อมูลการประชุม วาระ และนาทีที่แชร์ในระดับ MTUN" },
    { title: "Documents & Reports", desc: "ศูนย์รวมเอกสารรายงานและสรุปผลที่แชร์ข้ามมหาวิทยาลัย" },
  ];

  const publicMeetings = resources?.meetings || [];
  const publicDocuments = resources?.documents || [];

  const renderActivityCard = (activity: Activity) => ({
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="activities" alt={activity.type} />
        <div>
          <p className="text-xs text-slate-500">{activity.date ? new Date(activity.date).toLocaleDateString() : "—"}</p>
          <h3 className="text-base font-semibold text-slate-900 m-0">{activity.company?.name || activity.type}</h3>
          <p className="text-xs text-slate-500">
            Contributed by: {activity.university?.shortCode || activity.university?.name || "MTUN"}
          </p>
        </div>
      </article>
    ),
  });

  const renderMeetingCard = (meeting: PublicResources["meetings"][number]) => ({
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="meetings" alt={meeting.title} />
        <div className="text-xs text-slate-500">
          {meeting.university.shortCode || meeting.university.name} · {new Date(meeting.date).toLocaleDateString()}
        </div>
        <h3 className="text-base font-semibold text-slate-900 m-0">{meeting.title}</h3>
        {meeting.minutes && <p className="text-sm text-slate-600">{meeting.minutes}</p>}
      </article>
    ),
  });

  const renderDocumentCard = (doc: PublicResources["documents"][number]) => ({
    href: doc.url || `${serverBase}/uploads/${doc.fileName}`,
    node: (
      <article style={cardSurfaceStyle}>
        <CardImage fallback="documents" alt={doc.originalName} />
        <div className="text-xs text-slate-500">
          {doc.type || "Document"} · {new Date(doc.createdAt).toLocaleDateString()}
        </div>
        <h3 className="text-base font-semibold text-slate-900 m-0">{doc.originalName}</h3>
      </article>
    ),
  });

  return (
    <div className="bg-white text-slate-900">
      <div className="bg-gradient-to-b from-slate-900 to-slate-800 text-white">
        <div className="mx-auto max-w-6xl px-0 pb-6">
          <HeroCarousel
            interval={10000}
            slides={[
              {
                video: { provider: "youtube", id: "kZRJ7Ex4K_s", start: 0 },
                title: "MTUN Collaboration Hub",
                subtitle: "Highlights and metrics from across the Malaysian Technical University Network.",
                ctas: [
                  { href: "#snapshot", label: "MTUN snapshot" },
                  { href: "#system", label: "Staff" },
                ],
              },
              {
                video: { provider: "youtube", id: "DjT7kt4TWNU", start: 35 },
                title: t("mtun_hero_programmes") || "Programmes & Initiatives",
                subtitle: t("mtun_hero_programmes_subtitle") || "Teaching Factory, WBL, and collaborative projects.",
                ctas: [{ href: "#system", label: t("learn_more") || "Learn more" }],
              },
            ]}
          />
        </div>
        <div className="bg-white">
          <LogoMarquee
            logos={[
              { src: "/logos/mtun.png", alt: "MTUN" },
              { src: "/logos/uthm.png", alt: "UTHM" },
              { src: "/logos/utem.png", alt: "UTeM" },
              { src: "/logos/umpsa.png", alt: "UMPSA" },
              { src: "/logos/unimap.png", alt: "UniMAP" },
            ]}
          />
        </div>
      </div>

      <Section id="about" title="About MTUN">
        <div className="grid gap-6 lg:grid-cols-[2fr,3fr]">
          <div className="space-y-4 text-slate-600">
            <p>
              The Malaysian Technical University Network (MTUN) connects technical universities to produce work-ready graduates, applied research, and
              strong industry partnerships across Malaysia.
            </p>
            <p>
              The MTUN Deans’ Information System centralizes collaboration data for university leaders—staff profiles, industry engagements, facilities,
              meetings, minutes, and reports—so every Dean can see their own university’s status and contribute to network-wide visibility.
            </p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            {(universities.length ? universities : [{ id: "placeholder", name: "Loading universities…", shortCode: "", address: "" }]).map((u) => (
              <article
                key={u.id}
                className="rounded-2xl border border-slate-100 p-4 shadow-md hover:shadow-lg transition"
                style={{ background: "linear-gradient(135deg, #f8fafc, #fff)" }}
                aria-label={u.name}
              >
                <div className="flex items-center gap-3">
                  {u.logoUrl ? (
                    <img src={u.logoUrl} alt={u.shortCode || u.name} className="h-12 w-12 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200 text-sm font-bold text-slate-600">
                      {u.shortCode || "MTUN"}
                    </div>
                  )}
                  <div>
                    <p className="text-sm uppercase text-slate-500">{u.shortCode}</p>
                    <p className="font-semibold">{u.name}</p>
                  </div>
                </div>
                <p className="mt-3 text-sm text-slate-500">{u.address || "Address coming soon"}</p>
                {u.domain && (
                  <a href={u.domain.startsWith("http") ? u.domain : `https://${u.domain}`} target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-primary">
                    Visit website →
                  </a>
                )}
              </article>
            ))}
          </div>
        </div>
      </Section>

      <Section id="staff" title="Executives & Staff">
        <p className="text-slate-600 mb-4 text-center">Latest staff added by member universities with MTUN-level visibility.</p>
        <div className="grid gap-3 md:grid-cols-2">
          {(universities.length ? universities : [{ id: "placeholder", name: "Loading…", shortCode: "MTUN" }]).map((u) => (
            <div
              key={u.id}
              className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 shadow-sm"
              style={{ background: "linear-gradient(135deg, #e0e7ff, #fff)" }}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-slate-900">{u.shortCode || u.name}</span>
                <span className="text-xs text-slate-500">MTUN visibility</span>
              </div>
              <p className="text-xs text-slate-500 mt-2">{u.name}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="system" title="About the System">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {moduleCards.map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-100 p-5 shadow-md"
              style={{ background: "linear-gradient(135deg, #eef2ff, #fff)" }}
            >
              <h3 className="text-lg font-semibold text-slate-900">{card.title}</h3>
              <p className="mt-2 text-sm text-slate-600">{card.desc}</p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="snapshot" title="MTUN Snapshot">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Universities", value: snapshot?.universities },
            { label: "Industry Contacts", value: snapshot?.companies },
            { label: "Activities Logged", value: snapshot?.activities },
            { label: "Shared Meetings", value: snapshot?.meetings },
          ].map((stat) => (
            <div
              key={stat.label}
              className="rounded-2xl border border-slate-200 p-6 text-center shadow"
              style={{ background: "linear-gradient(135deg, #f8fafc, #ffffff)" }}
            >
              <p className="text-sm uppercase tracking-wider text-slate-500">{stat.label}</p>
              <p className="mt-3 text-3xl font-bold text-slate-900">{loading ? "…" : stat.value ?? "0"}</p>
            </div>
          ))}
        </div>
      </Section>

      <ModuleCarousel
        id="activities-slider"
        title="Industries & Activities"
        description="Industry partners added to the MTUN network."
        items={activities}
        renderItem={(item) => renderActivityCard(item)}
        emptyText="No industry activities yet."
      />

      <ModuleCarousel
        id="meetings-slider"
        title="Meetings & Minutes"
        description="Meetings shared with MTUN-wide visibility."
        items={publicMeetings}
        renderItem={(item) => renderMeetingCard(item)}
        emptyText="No shared meetings yet."
      />

      <footer className="bg-slate-900 text-slate-200">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 md:flex-row md:justify-between">
          <div>
            <p className="text-xl font-semibold text-white">MTUN Collaboration Office</p>
            <p className="text-sm text-slate-400">Public Affairs & Liaison · Putrajaya, Malaysia</p>
          </div>
          <div className="flex gap-8 text-sm">
            <div className="space-y-2">
              <p className="font-semibold text-white">Links</p>
              <Link href="/login" className="block text-slate-300 hover:text-white">
                Login
              </Link>
              <a href="#about" className="block text-slate-300 hover:text-white">
                About MTUN
              </a>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-white">Universities</p>
              {universities.slice(0, 4).map((u) => (
                <span key={u.id} className="block text-slate-300">
                  {u.shortCode || u.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
