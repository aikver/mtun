"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { getToken } from "@/lib/auth";

type Company = { id: string; name: string };
type Meeting = {
  id: string;
  title: string;
  date?: string | null;
  notes?: string | null;
  agenda?: string[];
  minutes?: string | null;
  invitees?: string[];
  confidential?: boolean;
  published: boolean;
  visibility?: "PRIVATE" | "UNIVERSITY" | "MTUN";
  companyId?: string | null;
  company?: { id: string; name: string } | null;
};
type MeetingDoc = { id: string; originalName: string; fileName: string; url?: string | null; createdAt: string; type?: string | null };

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const serverBase = (apiBase.endsWith("/api") ? apiBase.slice(0, -4) : apiBase).replace(/\/$/, "");

const INITIAL_FORM = {
  title: "",
  date: "",
  companyId: "",
  notes: "",
  agenda: "",
  minutes: "",
  invitees: "",
  visibility: "PRIVATE" as Meeting["visibility"],
  confidential: false,
  published: false,
};

const splitList = (value?: string) =>
  value
    ? value
        .split(/[\n,]/)
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

export default function DMeetings() {
  const { t, fDate } = useI18n();
  const [rows, setRows] = useState<Meeting[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [query, setQuery] = useState("");
  const [filterPublished, setFilterPublished] = useState<"any" | "pub" | "unpub">("any");
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<MeetingDoc[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentUploading, setAttachmentUploading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const loadMeetings = async () => {
    setRows(await fetcher("/meetings"));
  };

  useEffect(() => {
    loadMeetings();
    fetcher("/companies").then(setCompanies).catch(() => setCompanies([]));
  }, []);

  const selectedMeeting = useMemo(() => rows.find((row) => row.id === selectedId) || null, [rows, selectedId]);

  const loadAttachments = async (meetingId: string) => {
    setAttachmentsLoading(true);
    try {
      const docs = await fetcher(`/documents?entity=Meeting&entityId=${meetingId}`);
      setAttachments(docs);
    } catch {
      setAttachments([]);
    } finally {
      setAttachmentsLoading(false);
    }
  };

  useEffect(() => {
    if (selectedId) {
      loadAttachments(selectedId);
    } else {
      setAttachments([]);
    }
  }, [selectedId]);

  const uploadAttachment = async () => {
    if (!selectedMeeting || !attachmentFile) return;
    setAttachmentUploading(true);
    setAttachmentError(null);
    try {
      const fd = new FormData();
      fd.append("file", attachmentFile);
      fd.append("linkedEntity", "Meeting");
      fd.append("entityId", selectedMeeting.id);
      const token = typeof window !== "undefined" ? getToken() : null;
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const res = await fetch(`${apiBase}/documents/upload`, { method: "POST", body: fd, headers });
      if (!res.ok) throw new Error("Upload failed");
      setAttachmentFile(null);
      loadAttachments(selectedMeeting.id);
    } catch (err) {
      setAttachmentError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setAttachmentUploading(false);
    }
  };

  const removeAttachment = async (docId: string) => {
    await fetcher(`/documents/${docId}`, { method: "DELETE" });
    if (selectedMeeting) {
      loadAttachments(selectedMeeting.id);
    }
  };

  const clearSelection = () => {
    setSelectedId(null);
    setAttachments([]);
    setAttachmentFile(null);
    setAttachmentError(null);
  };

  useEffect(() => {
    if (selectedId && !rows.find((row) => row.id === selectedId)) {
      setSelectedId(null);
      setAttachments([]);
      setAttachmentFile(null);
      setAttachmentError(null);
    }
  }, [rows, selectedId]);

  const filteredRows = useMemo(
    () =>
      rows.filter(
        (meeting) =>
          (!query || meeting.title.toLowerCase().includes(query.toLowerCase()) || meeting.company?.name?.toLowerCase().includes(query.toLowerCase())) &&
          (filterPublished === "any" || (filterPublished === "pub" ? meeting.published : !meeting.published))
      ),
    [rows, query, filterPublished]
  );

  const handleChange = (field: keyof typeof form, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
  };

  const submit = async () => {
    if (!form.title.trim()) return;
    const payload = {
      title: form.title.trim(),
      date: form.date || null,
      companyId: form.companyId || null,
      notes: form.notes || null,
      agenda: splitList(form.agenda),
      minutes: form.minutes || null,
      invitees: splitList(form.invitees),
      confidential: form.confidential,
      visibility: form.visibility,
      published: Boolean(form.published),
    };
    if (editingId) {
      await fetcher(`/meetings/${editingId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } else {
      await fetcher("/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    }
    resetForm();
    loadMeetings();
  };

  const onEdit = (meeting: Meeting) => {
    setEditingId(meeting.id);
    setForm({
      title: meeting.title,
      date: meeting.date ? meeting.date.slice(0, 16) : "",
      companyId: meeting.companyId || "",
      notes: meeting.notes || "",
      agenda: (meeting.agenda || []).join("\n"),
      minutes: meeting.minutes || "",
      invitees: (meeting.invitees || []).join(", "),
      visibility: meeting.visibility || "PRIVATE",
      confidential: Boolean(meeting.confidential),
      published: Boolean(meeting.published),
    });
  };

  const togglePublished = async (meeting: Meeting, value: boolean) => {
    await fetcher(`/meetings/${meeting.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published: value }),
    });
    loadMeetings();
  };

  const updateVisibility = async (meeting: Meeting, visibility: Meeting["visibility"]) => {
    await fetcher(`/meetings/${meeting.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ visibility }),
    });
    loadMeetings();
  };

  const remove = async (id: string) => {
    await fetcher(`/meetings/${id}`, { method: "DELETE" });
    if (selectedId === id) {
      clearSelection();
    }
    loadMeetings();
  };

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title={t("meetings")} subtitle={t("nav_meeting_drafts")} />
          <Card title={editingId ? t("edit") : t("new_meeting_draft")}>
            <div style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
              <input placeholder={`${t("title_col")}*`} value={form.title} onChange={(e) => handleChange("title", e.target.value)} />
              <input type="datetime-local" value={form.date} onChange={(e) => handleChange("date", e.target.value)} />
              <select value={form.companyId} onChange={(e) => handleChange("companyId", e.target.value)}>
                <option value="">{t("nav_industry_contacts")}</option>
                {companies.map((company) => (
                  <option key={company.id} value={company.id}>
                    {company.name}
                  </option>
                ))}
              </select>
              <select value={form.visibility} onChange={(e) => handleChange("visibility", e.target.value as any)}>
                <option value="PRIVATE">Private</option>
                <option value="UNIVERSITY">University</option>
                <option value="MTUN">MTUN</option>
              </select>
              <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input type="checkbox" checked={form.confidential} onChange={(e) => handleChange("confidential", e.target.checked)} />
                {t("meeting_confidential") ?? "Confidential minutes"}
              </label>
              <label style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <input type="checkbox" checked={form.published} onChange={(e) => handleChange("published", e.target.checked)} />
                {t("published")}
              </label>
            </div>
            <textarea placeholder={t("meeting_agenda") ?? "Agenda (one per line)"} value={form.agenda} onChange={(e) => handleChange("agenda", e.target.value)} style={{ marginTop: 8 }} />
            <textarea placeholder={t("meeting_minutes") ?? "Minutes"} value={form.minutes} onChange={(e) => handleChange("minutes", e.target.value)} style={{ marginTop: 8 }} />
            <textarea placeholder={t("meeting_invitees") ?? "Invitees (emails)"} value={form.invitees} onChange={(e) => handleChange("invitees", e.target.value)} style={{ marginTop: 8 }} />
            <textarea placeholder={t("description") ?? "Notes"} value={form.notes} onChange={(e) => handleChange("notes", e.target.value)} style={{ marginTop: 8 }} />
            <div style={{ marginTop: 12, display: "flex", gap: 8 }}>
              <button onClick={submit}>{editingId ? t("save") : t("create")}</button>
              {editingId && (
                <button onClick={resetForm} style={{ background: "transparent", border: "1px solid #94a3b8", color: "#475569" }}>
                  {t("cancel")}
                </button>
              )}
            </div>
          </Card>

          <Card title={t("nav_meeting_drafts")}>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
              <input placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} />
              <select value={filterPublished} onChange={(e) => setFilterPublished(e.target.value as any)}>
                <option value="any">{t("any")}</option>
                <option value="pub">{t("published")}</option>
                <option value="unpub">{t("unpublished")}</option>
              </select>
              <button
                onClick={() => {
                  setQuery("");
                  setFilterPublished("any");
                }}
              >
                {t("clear_filters")}
              </button>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table>
                <thead>
                  <tr>
                    <th>{t("title_col")}</th>
                    <th>{t("nav_industry_contacts")}</th>
                    <th>{t("date")}</th>
                    <th>{t("meeting_agenda")}</th>
                    <th>{t("meeting_minutes")}</th>
                    <th>{t("meeting_invitees")}</th>
                    <th>{t("meeting_confidential") ?? "Confidential"}</th>
                    <th>{t("visibility") ?? "Visibility"}</th>
                    <th>{t("published")}</th>
                    <th>{t("action")}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td colSpan={10} style={{ color: "#64748b" }}>
                        {t("no_items")}
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((meeting) => (
                      <tr key={meeting.id}>
                        <td>{meeting.title}</td>
                        <td>
                          {meeting.company?.name ? (
                            <Link href={`/d/industries?companyId=${meeting.companyId || ""}`} style={{ color: "#0A66C2" }}>
                              {meeting.company.name}
                            </Link>
                          ) : (
                            "-"
                          )}
                        </td>
                        <td>{meeting.date ? fDate(meeting.date) : "-"}</td>
                        <td>{meeting.agenda?.length ? meeting.agenda.join(", ") : "-"}</td>
                        <td>{meeting.minutes ? meeting.minutes.slice(0, 80) + (meeting.minutes.length > 80 ? "…" : "") : "-"}</td>
                        <td>{meeting.invitees?.join(", ") || "-"}</td>
                        <td>{meeting.confidential ? t("yes") || "Yes" : t("no") || "No"}</td>
                        <td>
                          <select value={meeting.visibility || "PRIVATE"} onChange={(e) => updateVisibility(meeting, e.target.value as Meeting["visibility"])}>
                            <option value="PRIVATE">Private</option>
                            <option value="UNIVERSITY">University</option>
                            <option value="MTUN">MTUN</option>
                          </select>
                        </td>
                        <td>
                          <input type="checkbox" checked={!!meeting.published} onChange={(e) => togglePublished(meeting, e.target.checked)} />
                        </td>
                        <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <button onClick={() => setSelectedId(meeting.id)}>{t("view_details") ?? "Details"}</button>
                          <button onClick={() => onEdit(meeting)}>{t("edit")}</button>
                          <button onClick={() => remove(meeting.id)}>{t("delete")}</button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Card>
          {selectedMeeting && (
            <Card
              title={`${t("meeting_details") ?? "Meeting details"} — ${selectedMeeting.title}`}
              cta={
                <button onClick={clearSelection} style={{ border: "1px solid #cbd5f5", background: "#fff", borderRadius: 999, padding: "6px 14px" }}>
                  {t("clear_selection")}
                </button>
              }
            >
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
                <div>
                  <strong>{t("date")}</strong>
                  <p>{selectedMeeting.date ? fDate(selectedMeeting.date) : "-"}</p>
                </div>
                <div>
                  <strong>{t("nav_industry_contacts")}</strong>
                  <p>
                    {selectedMeeting.company ? (
                      <Link href={`/d/industries?companyId=${selectedMeeting.companyId || ""}`} style={{ color: "#0A66C2" }}>
                        {selectedMeeting.company.name}
                      </Link>
                    ) : (
                      "-"
                    )}
                  </p>
                </div>
                <div>
                  <strong>{t("visibility") ?? "Visibility"}</strong>
                  <p>{selectedMeeting.visibility || "PRIVATE"}</p>
                </div>
                <div>
                  <strong>{t("meeting_confidential") ?? "Confidential minutes"}</strong>
                  <p>{selectedMeeting.confidential ? t("yes") || "Yes" : t("no") || "No"}</p>
                </div>
                <div>
                  <strong>{t("meeting_invitees") ?? "Invitees"}</strong>
                  <p style={{ whiteSpace: "pre-line" }}>{selectedMeeting.invitees?.length ? selectedMeeting.invitees.join(", ") : "-"}</p>
                </div>
              </div>
              <div style={{ marginTop: 12, display: "grid", gap: 12 }}>
                <div>
                  <strong>{t("meeting_agenda") ?? "Agenda"}</strong>
                  {selectedMeeting.agenda?.length ? (
                    <ul style={{ marginTop: 6, paddingLeft: 18 }}>
                      {selectedMeeting.agenda.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p style={{ color: "#64748b" }}>{t("no_items")}</p>
                  )}
                </div>
                <div>
                  <strong>{t("meeting_minutes") ?? "Minutes"}</strong>
                  <p style={{ whiteSpace: "pre-line" }}>{selectedMeeting.minutes || "-"}</p>
                </div>
                {selectedMeeting.notes && (
                  <div>
                    <strong>{t("notes") ?? "Notes"}</strong>
                    <p style={{ whiteSpace: "pre-line" }}>{selectedMeeting.notes}</p>
                  </div>
                )}
              </div>
              <div style={{ marginTop: 16 }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                  <strong>{t("attachments") ?? "Attachments"}</strong>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
                    <input type="file" onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)} />
                    <button onClick={uploadAttachment} disabled={!attachmentFile || attachmentUploading}>
                      {attachmentUploading ? t("uploading") ?? "Uploading…" : t("upload_attachment") ?? "Upload file"}
                    </button>
                  </div>
                </div>
                {attachmentError && <p style={{ color: "#b91c1c" }}>{attachmentError}</p>}
                <div style={{ marginTop: 12, overflowX: "auto" }}>
                  {attachmentsLoading ? (
                    <p>{t("loading")}</p>
                  ) : attachments.length === 0 ? (
                    <p style={{ color: "#64748b" }}>{t("no_items")}</p>
                  ) : (
                    <table>
                      <thead>
                        <tr>
                          <th>{t("name")}</th>
                          <th>{t("type_")}</th>
                          <th>{t("date")}</th>
                          <th>{t("action")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attachments.map((doc) => (
                          <tr key={doc.id}>
                            <td>
                              <a href={attachmentLink(doc)} target="_blank" rel="noreferrer">
                                {doc.originalName}
                              </a>
                            </td>
                            <td>{doc.type || "-"}</td>
                            <td>{fDate(doc.createdAt)}</td>
                            <td style={{ display: "flex", gap: 8 }}>
                              <a href={attachmentLink(doc)} target="_blank" rel="noreferrer">
                                {t("download")}
                              </a>
                              <button onClick={() => removeAttachment(doc.id)}>{t("delete")}</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            </Card>
          )}
        </div>
      </main>
    </RoleGate>
  );
}

function attachmentLink(doc: MeetingDoc) {
  return doc.url || `${serverBase}/uploads/${doc.fileName}`;
}
