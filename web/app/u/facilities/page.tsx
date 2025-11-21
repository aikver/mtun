"use client";
import { useEffect, useMemo, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";
import { useI18n } from "@/lib/i18n";

type Facility = {
  id: string;
  name: string;
  location?: string | null;
  contactPerson?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  keywords: string[];
  description?: string | null;
};

export default function UFacilities() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [query, setQuery] = useState("");
  const { t } = useI18n();

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const rows = await fetcher("/facilities");
        if (mounted) setFacilities(rows);
      } catch (err) {
        console.warn("[Facilities] Failed to load facilities", err);
        if (mounted) setFacilities([]);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, []);

  const filtered = useMemo(
    () =>
      facilities.filter(
        (facility) =>
          !query ||
          facility.name.toLowerCase().includes(query.toLowerCase()) ||
          facility.keywords.some((kw) => kw.toLowerCase().includes(query.toLowerCase()))
      ),
    [facilities, query]
  );

  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("nav_facilities")} subtitle={t("facilities_desc") ?? t("nav_facilities")} />
          <Card title={t("search")}>
            <input
              placeholder={t("search")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ padding: "8px 12px", border: "1px solid #cbd5f5", borderRadius: 8, minWidth: 240 }}
            />
          </Card>
          <Card title={t("nav_facilities")}>
            {filtered.length === 0 ? (
              <p style={{ color: "#64748b" }}>{t("no_items")}</p>
            ) : (
              <div style={{ display: "grid", gap: 12 }}>
                {filtered.map((facility) => (
                  <article key={facility.id} style={{ border: "1px solid #e2e8f0", borderRadius: 16, padding: 16 }}>
                    <h3 style={{ marginTop: 0 }}>{facility.name}</h3>
                    <p style={{ margin: "4px 0", color: "#475569" }}>{facility.location || t("location")}</p>
                    <p style={{ margin: "4px 0" }}>
                      <strong>{t("contact_person")}:</strong> {facility.contactPerson || "-"}
                    </p>
                    <p style={{ margin: "4px 0" }}>
                      <strong>{t("contact_phone")}:</strong> {facility.contactPhone || "-"}
                    </p>
                    <p style={{ margin: "4px 0" }}>
                      <strong>{t("contact_email") ?? "Email"}:</strong> {facility.contactEmail || "-"}
                    </p>
                    {facility.description && <p style={{ margin: "8px 0", color: "#475569" }}>{facility.description}</p>}
                    <div style={{ fontSize: 12, color: "#94a3b8" }}>{facility.keywords.join(", ")}</div>
                  </article>
                ))}
              </div>
            )}
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
