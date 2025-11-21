"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import { fetcher } from "@/utils/fetcher";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";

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
  company?: { id: string; name: string } | null;
};
type MeetingDoc = { id: string; originalName: string; fileName: string; url?: string | null; createdAt: string; type?: string | null };

const apiBase = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";
const serverBase = (apiBase.endsWith("/api") ? apiBase.slice(0, -4) : apiBase).replace(/\/$/, "");

export default function UMeetings() {
  const [rows, setRows] = useState<Meeting[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, fDate } = useI18n();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"list" | "calendar">("list");
  const today = new Date();
  const [calMonth, setCalMonth] = useState<Date>(new Date(today.getFullYear(), today.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedMeetingId, setSelectedMeetingId] = useState<string | null>(null);
  const [attachments, setAttachments] = useState<MeetingDoc[]>([]);
  const [attachmentsLoading, setAttachmentsLoading] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        setRows(await fetcher("/meetings"));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(
    () =>
      rows.filter(
        (meeting) =>
          !query ||
          meeting.title.toLowerCase().includes(query.toLowerCase()) ||
          meeting.company?.name?.toLowerCase().includes(query.toLowerCase()) ||
          meeting.agenda?.some((item) => item.toLowerCase().includes(query.toLowerCase()))
      ),
    [rows, query]
  );
  const selectedMeeting = useMemo(() => rows.find((row) => row.id === selectedMeetingId) || null, [rows, selectedMeetingId]);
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
    if (selectedMeetingId) {
      loadAttachments(selectedMeetingId);
    } else {
      setAttachments([]);
    }
  }, [selectedMeetingId]);
  const clearSelection = () => {
    setSelectedMeetingId(null);
    setAttachments([]);
  };
  useEffect(() => {
    if (selectedMeetingId && !rows.find((row) => row.id === selectedMeetingId)) {
      setSelectedMeetingId(null);
      setAttachments([]);
    }
  }, [rows, selectedMeetingId]);
  // Calendar helpers
  const y = calMonth.getFullYear();
  const m = calMonth.getMonth();
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const firstWeekday = new Date(y, m, 1).getDay();
  const gridCells = Array.from({ length: 42 }, (_, i) => i);
  const ym = `${y}-${String(m+1).padStart(2,'0')}`;
  const fmtLocal = (d: Date) => {
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth()+1).padStart(2,'0');
    const dd = String(d.getDate()).padStart(2,'0');
    return `${yyyy}-${mm}-${dd}`;
  };
  const meetingsMap = new Map<string, Meeting[]>();
  for (const mt of rows) {
    if (!mt.date) continue;
    const d = new Date(mt.date);
    if (d.getFullYear()===y && d.getMonth()===m) {
      const key = fmtLocal(d);
      const arr = meetingsMap.get(key) || [];
      arr.push(mt);
      meetingsMap.set(key, arr);
    }
  }
  const prevMonth = () => setCalMonth(new Date(y, m-1, 1));
  const nextMonth = () => setCalMonth(new Date(y, m+1, 1));
  return (
    <RoleGate allowed={["DEAN"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap:16 }}>
          <PageHeader title={t("meetings")} subtitle={t("nav_meeting_minutes")} />
          <Card title={t("search")}>
            <input placeholder={t("search")} value={query} onChange={(e) => setQuery(e.target.value)} style={{ padding: "8px 12px", borderRadius: 8, border: "1px solid #cbd5f5" }} />
          </Card>
          <div style={{ display:'flex', gap:8, alignItems:'center' }}>
            <button onClick={()=>setView('list')} disabled={view==='list'}>List</button>
            <button onClick={()=>{ setView('calendar'); setSelectedDate(''); }} disabled={view==='calendar'}>Calendar</button>
          </div>
          {view==='list' && (
          <Card title={t("meetings")}>
            {loading? <p>{t('loading')}</p> : (
              <div style={{ overflowX:'auto' }}>
                <table>
                  <thead><tr><th>{t('title_col')}</th><th>{t('nav_industry_contacts')}</th><th>{t('date')}</th><th>{t('meeting_agenda')}</th><th>{t('meeting_minutes')}</th><th>{t('meeting_invitees')}</th><th>{t('meeting_confidential') ?? 'Confidential'}</th><th>{t('visibility')}</th><th>{t('action')}</th></tr></thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={9} style={{ color:'#64748b' }}>{t('no_items')}</td></tr>
                    ) : filtered.map(m=> (
                    <tr key={m.id}>
                      <td>{m.title}</td>
                      <td>{m.company?.name ? (
                        <Link href={`/u/industries?companyId=${m.company?.id || ''}`} style={{ color: '#0A66C2' }}>
                          {m.company.name}
                        </Link>
                      ) : '-'}</td>
                      <td>{m.date? fDate(m.date): '-'}</td>
                      <td>{m.agenda?.join(', ') || '-'}</td>
                      <td>{m.minutes ? m.minutes.slice(0,80) + (m.minutes.length>80?'…':'') : '-'}</td>
                      <td>{m.invitees?.join(', ') || '-'}</td>
                      <td>{m.confidential ? t('yes') || 'Yes' : t('no') || 'No'}</td>
                      <td>{m.visibility || 'PRIVATE'}</td>
                      <td><button onClick={()=> setSelectedMeetingId(m.id)}>{t('view_details') ?? 'Details'}</button></td>
                    </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          )}

          {view==='calendar' && (
            <Card title={`${calMonth.toLocaleString(undefined, { month: 'long' })} ${y}`}>
              <div style={{ display:'flex', gap:8, alignItems:'center', marginBottom:8 }}>
                <button onClick={prevMonth}>◀</button>
                <div style={{ fontWeight:600 }}>{calMonth.toLocaleString(undefined, { month: 'long', year:'numeric' })}</div>
                <button onClick={nextMonth}>▶</button>
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(7, 1fr)', gap:6, textAlign:'center', color:'#64748b', fontSize:12 }}>
                {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=> <div key={d}>{d}</div>)}
              </div>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(7, 1fr)', gap:6, marginTop:6 }}>
                {gridCells.map((i) => {
                  const dayNum = i - firstWeekday + 1;
                  const inMonth = dayNum>=1 && dayNum<=daysInMonth;
                  const dateKey = inMonth ? `${ym}-${String(dayNum).padStart(2,'0')}` : '';
                  const count = inMonth ? (meetingsMap.get(dateKey)?.length || 0) : 0;
                  const selected = selectedDate===dateKey;
                  return (
                    <div key={i} onClick={()=> inMonth && setSelectedDate(dateKey)}
                      style={{ minHeight:70, border:'1px solid var(--border)', borderRadius:8, padding:6, background: selected ? 'rgba(10,102,194,0.08)' : '#fff', cursor: inMonth? 'pointer':'default', opacity: inMonth? 1: 0.5 }}>
                      <div style={{ fontSize:12, color:'#64748b' }}>{inMonth ? dayNum : ''}</div>
                      {count>0 && (
                        <div style={{ marginTop:6, fontSize:12, color:'#0f172a' }}>
                          <span style={{ display:'inline-block', minWidth:18, height:18, lineHeight:'18px', borderRadius:9, background:'var(--accent)', color:'#fff' }}>{count}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              <div style={{ marginTop:12 }}>
                {selectedDate ? (
                  <>
                    <div style={{ fontWeight:600, marginBottom:6 }}>{selectedDate}</div>
                    <ul style={{ margin:0, paddingLeft:18 }}>
                      {(meetingsMap.get(selectedDate) || []).map(mt => (
                        <li key={mt.id}>
                          <strong>{mt.title}</strong> {mt.date? `(${fDate(mt.date)})` : ''} — {mt.company?.name || '-'}
                          {mt.agenda?.length ? (
                            <ul>
                              {mt.agenda.map((a,i)=>(<li key={i}>{a}</li>))}
                            </ul>
                          ) : null}
                          {mt.minutes && <p style={{ margin:0 }}>{mt.minutes}</p>}
                          <button onClick={()=> setSelectedMeetingId(mt.id)} style={{ marginTop:6 }}>{t('view_details') ?? 'Details'}</button>
                        </li>
                      ))}
                      {((meetingsMap.get(selectedDate) || []).length===0) && <div style={{ color:'#64748b' }}>{t('no_items')}</div>}
                    </ul>
                  </>
                ) : (
                  <div style={{ color:'#64748b' }}>{t('no_items')}</div>
                )}
              </div>
            </Card>
          )}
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
                      <Link href={`/u/industries?companyId=${selectedMeeting.company.id}`} style={{ color: "#0A66C2" }}>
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
                <strong>{t("attachments") ?? "Attachments"}</strong>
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
                            <td>
                              <a href={attachmentLink(doc)} target="_blank" rel="noreferrer">
                                {t("download")}
                              </a>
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
