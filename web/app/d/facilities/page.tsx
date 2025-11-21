"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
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

const INITIAL_FORM: Partial<Facility> = {
  name: "",
  location: "",
  contactPerson: "",
  contactPhone: "",
  contactEmail: "",
  description: "",
  keywords: [],
};

export default function DFacilities() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [form, setForm] = useState<Partial<Facility>>(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filterKeyword, setFilterKeyword] = useState("");
  const { t } = useI18n();
  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFacilities(await fetcher("/facilities"));
    } catch (err: any) {
      setFacilities([]);
      setError(err?.message || t("failed_to_load"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleChange = (field: keyof Facility, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const parseKeywords = (value?: string[] | string | null) => {
    if (!value) return [];
    if (Array.isArray(value)) return value;
    return value.split(",").map((item) => item.trim()).filter(Boolean);
  };

  const handleSubmit = async () => {
    if (!form.name?.trim()) return;
    const payload = {
      name: form.name.trim(),
      location: form.location || null,
      contactPerson: form.contactPerson || null,
      contactPhone: form.contactPhone || null,
      contactEmail: form.contactEmail || null,
      description: form.description || null,
      keywords: parseKeywords(form.keywords as string[] | string),
    };
    if (editingId) {
      await fetcher(`/facilities/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetcher("/facilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    setForm(INITIAL_FORM);
    setEditingId(null);
    load();
  };

  const onEdit = (facility: Facility) => {
    setEditingId(facility.id);
    setForm({
      name: facility.name,
      location: facility.location || "",
      contactPerson: facility.contactPerson || "",
      contactPhone: facility.contactPhone || "",
      contactEmail: facility.contactEmail || "",
      description: facility.description || "",
      keywords: facility.keywords,
    });
  };

  const onCancel = () => {
    setEditingId(null);
    setForm(INITIAL_FORM);
  };

  const onDelete = async (id: string) => {
    await fetcher(`/facilities/${id}`, { method: "DELETE" });
    load();
  };

  const filteredFacilities = useMemo(() => {
    return facilities.filter((facility) => {
      const matchesQuery =
        !query ||
        facility.name.toLowerCase().includes(query.toLowerCase()) ||
        facility.location?.toLowerCase().includes(query.toLowerCase()) ||
        facility.keywords.some((kw) => kw.toLowerCase().includes(query.toLowerCase()));
      const matchesKeyword = !filterKeyword || facility.keywords.includes(filterKeyword);
      return matchesQuery && matchesKeyword;
    });
  }, [facilities, query, filterKeyword]);

  const availableKeywords = useMemo(() => {
    const set = new Set<string>();
    facilities.forEach((facility) => facility.keywords.forEach((kw) => set.add(kw)));
    return Array.from(set);
  }, [facilities]);

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("nav_facilities")} subtitle={t("data_entry_home_subtitle")} />
          <Card title={editingId ? t("edit") : t("add")}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input placeholder={`${t("name")}*`} value={form.name || ""} onChange={(e) => handleChange("name", e.target.value)} />
              <input placeholder={t("location") ?? "Location"} value={form.location || ""} onChange={(e) => handleChange("location", e.target.value)} />
              <input placeholder={t("contact_person")} value={form.contactPerson || ""} onChange={(e) => handleChange("contactPerson", e.target.value)} />
              <input placeholder={t("contact_phone")} value={form.contactPhone || ""} onChange={(e) => handleChange("contactPhone", e.target.value)} />
              <input placeholder={t("contact_email") ?? "Email"} value={form.contactEmail || ""} onChange={(e) => handleChange("contactEmail", e.target.value)} />
              <input
                placeholder={t("keywords_label") ?? "Keywords (comma separated)"}
                value={Array.isArray(form.keywords) ? form.keywords.join(", ") : (form.keywords as string) || ""}
                onChange={(e) => setForm((prev) => ({ ...prev, keywords: e.target.value }))}
              />
            </div>
            <textarea
              placeholder={t("description")}
              value={form.description || ""}
              onChange={(e) => handleChange("description", e.target.value)}
              style={{ marginTop: 8 }}
            />
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={handleSubmit}>{editingId ? t("save") : t("add")}</button>
              {editingId && (
                <button onClick={onCancel} style={{ background: "transparent", border: "1px solid #94a3b8", color: "#475569" }}>
                  {t("cancel")}
                </button>
              )}
            </div>
          </Card>
          <Card title={t("nav_facilities")}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
              <input
                placeholder={t("search")}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                style={{ minWidth: 220 }}
              />
              <select value={filterKeyword} onChange={(e) => setFilterKeyword(e.target.value)}>
                <option value="">{t("keywords_label")} — {t("any")}</option>
                {availableKeywords.map((kw) => (
                  <option key={kw} value={kw}>
                    {kw}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  setQuery("");
                  setFilterKeyword("");
                }}
              >
                {t("clear_filters")}
              </button>
            </div>
            {loading ? (
              <p>{t("loading")}</p>
            ) : error ? (
              <p style={{ color: "#b91c1c" }}>{error}</p>
            ) : filteredFacilities.length === 0 ? (
              <p style={{ color: "#64748b" }}>{t("no_items")}</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table>
                  <thead>
                    <tr>
                      <th>{t("name")}</th>
                      <th>{t("location") ?? "Location"}</th>
                      <th>{t("contact_person")}</th>
                      <th>{t("contact_email") ?? "Email"}</th>
                      <th>{t("contact_phone")}</th>
                      <th>{t("keywords_label") ?? "Keywords"}</th>
                      <th>{t("action")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFacilities.map((facility) => (
                      <tr key={facility.id}>
                        <td>{facility.name}</td>
                        <td>{facility.location || "-"}</td>
                        <td>{facility.contactPerson || "-"}</td>
                        <td>{facility.contactEmail || "-"}</td>
                        <td>{facility.contactPhone || "-"}</td>
                        <td>{facility.keywords.join(", ") || "-"}</td>
                        <td style={{ display: "flex", gap: 8 }}>
                          <button onClick={() => onEdit(facility)}>{t("edit")}</button>
                          <button onClick={() => onDelete(facility.id)}>{t("delete")}</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </main>
    </RoleGate>
  );
}
