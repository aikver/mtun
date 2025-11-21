"use client";
import { useEffect, useState } from "react";
import { fetcher } from "@/utils/fetcher";
import Modal from "@/components/Modal";
import Sidebar from "@/components/Sidebar";
import RoleGate from "@/components/RoleGate";
import PageHeader from "@/components/PageHeader";

type Industry = { id: string; name: string };
type Meeting = { id: string; title: string; date?: string | null; notes?: string | null; industryId?: string | null };
type Issue = { id: string; title: string; description?: string | null; status: string };

export default function DataEntryPage() {
  const [industries, setIndustries] = useState<Industry[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [issues, setIssues] = useState<Issue[]>([]);

  const [newIndustry, setNewIndustry] = useState("");
  const [newMeeting, setNewMeeting] = useState({ title: "", date: "", notes: "", industryId: "" });
  const [newIssue, setNewIssue] = useState({ title: "", description: "", status: "OPEN" });

  // Validation error states
  const [industryError, setIndustryError] = useState<string | null>(null);
  const [meetingError, setMeetingError] = useState<string | null>(null);
  const [issueError, setIssueError] = useState<string | null>(null);

  // Editing states
  const [editIndustry, setEditIndustry] = useState<{ id: string; name: string } | null>(null);
  const [editMeeting, setEditMeeting] = useState<{
    id: string;
    title: string;
    date: string;
    notes: string;
    industryId: string;
  } | null>(null);
  const [editIssue, setEditIssue] = useState<{
    id: string;
    title: string;
    description: string;
    status: string;
  } | null>(null);

  const loadAll = async () => {
    try {
      const [inds, meets, iss] = await Promise.all([
        fetcher("/industries"),
        fetcher("/meetings"),
        fetcher("/issues"),
      ]);
      setIndustries(inds);
      setMeetings(meets);
      setIssues(iss);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const createIndustry = async () => {
    const name = newIndustry.trim();
    if (!name) { setIndustryError('Name is required'); return; }
    if (name.length < 2) { setIndustryError('Name must be at least 2 characters'); return; }
    await fetcher("/industries", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setNewIndustry("");
    setIndustryError(null);
    loadAll();
  };

  const createMeeting = async () => {
    const title = newMeeting.title.trim();
    if (!title) { setMeetingError('Title is required'); return; }
    if (newMeeting.date && isNaN(Date.parse(newMeeting.date))) {
      setMeetingError('Invalid date format. Use YYYY-MM-DD');
      return;
    }
    await fetcher("/meetings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        date: newMeeting.date || undefined,
        notes: newMeeting.notes || undefined,
        industryId: newMeeting.industryId || undefined,
      }),
    });
    setNewMeeting({ title: "", date: "", notes: "", industryId: "" });
    setMeetingError(null);
    loadAll();
  };

  const createIssue = async () => {
    const title = newIssue.title.trim();
    if (!title) { setIssueError('Title is required'); return; }
    if (!['OPEN','IN_PROGRESS','RESOLVED'].includes(newIssue.status)) {
      setIssueError('Invalid status');
      return;
    }
    await fetcher("/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description: newIssue.description || undefined,
        status: newIssue.status,
      }),
    });
    setNewIssue({ title: "", description: "", status: "OPEN" });
    setIssueError(null);
    loadAll();
  };

  // Update handlers
  const saveIndustry = async () => {
    if (!editIndustry) return;
    const name = editIndustry.name.trim();
    if (!name) { alert('Name is required'); return; }
    if (name.length < 2) { alert('Name must be at least 2 characters'); return; }
    await fetcher(`/industries/${editIndustry.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    setEditIndustry(null);
    loadAll();
  };

  const saveMeeting = async () => {
    if (!editMeeting) return;
    const title = editMeeting.title.trim();
    if (!title) { alert('Title is required'); return; }
    if (editMeeting.date && isNaN(Date.parse(editMeeting.date))) { alert('Invalid date'); return; }
    await fetcher(`/meetings/${editMeeting.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        date: editMeeting.date || undefined,
        notes: editMeeting.notes || undefined,
        industryId: editMeeting.industryId || undefined,
      }),
    });
    setEditMeeting(null);
    loadAll();
  };

  const saveIssue = async () => {
    if (!editIssue) return;
    const title = editIssue.title.trim();
    if (!title) { alert('Title is required'); return; }
    if (!['OPEN','IN_PROGRESS','RESOLVED'].includes(editIssue.status)) { alert('Invalid status'); return; }
    await fetcher(`/issues/${editIssue.id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title,
        description: editIssue.description || undefined,
        status: editIssue.status,
      }),
    });
    setEditIssue(null);
    loadAll();
  };

  const deleteIndustry = async (id: string) => {
    await fetcher(`/industries/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const deleteMeeting = async (id: string) => {
    await fetcher(`/meetings/${id}`, { method: 'DELETE' });
    loadAll();
  };

  const deleteIssue = async (id: string) => {
    await fetcher(`/issues/${id}`, { method: 'DELETE' });
    loadAll();
  };

  return (
    <RoleGate allowed={["DATA_ENTRY"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ padding: 24, display: 'grid', gap: 32 }}>
          <PageHeader title="Data Entry" subtitle="Create and manage industries, meetings and issues" />
      <section>
        <h3>Industries</h3>
        <div style={{ display: 'flex', gap: 8 }}>
          <input placeholder="Industry name" value={newIndustry} onChange={(e) => setNewIndustry(e.target.value)} />
          <button onClick={createIndustry}>Add</button>
        </div>
        <div style={{ color: 'crimson' }}>{industryError}</div>
        <ul>
          {industries.map((i) => (
            <li key={i.id} style={{ display:'grid', gap:8, padding:'6px 0' }}>
              <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                <span>{i.name}</span>
                <button onClick={() => setEditIndustry({ id: i.id, name: i.name })}>Edit</button>
                <button onClick={() => deleteIndustry(i.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Meetings</h3>
        <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
          <input placeholder="Title" value={newMeeting.title} onChange={(e) => setNewMeeting({ ...newMeeting, title: e.target.value })} />
          <input placeholder="Date (YYYY-MM-DD)" value={newMeeting.date} onChange={(e) => setNewMeeting({ ...newMeeting, date: e.target.value })} />
          <input placeholder="Notes" value={newMeeting.notes} onChange={(e) => setNewMeeting({ ...newMeeting, notes: e.target.value })} />
          <select value={newMeeting.industryId} onChange={(e) => setNewMeeting({ ...newMeeting, industryId: e.target.value })}>
            <option value="">No industry</option>
            {industries.map((i) => (
              <option key={i.id} value={i.id}>{i.name}</option>
            ))}
          </select>
          <button onClick={createMeeting}>Add</button>
        </div>
        <div style={{ color: 'crimson' }}>{meetingError}</div>
        <ul>
          {meetings.map((m) => (
            <li key={m.id} style={{ display:'grid', gap:8, padding:'6px 0' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span>{m.title} {m.date ? `(${new Date(m.date).toLocaleDateString()})` : ''}</span>
                <button onClick={() => setEditMeeting({
                  id: m.id,
                  title: m.title,
                  date: m.date ? m.date.substring(0,10) : "",
                  notes: m.notes || "",
                  industryId: m.industryId || "",
                })}>Edit</button>
                <button onClick={() => deleteMeeting(m.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h3>Issues</h3>
        <div style={{ display: 'grid', gap: 8, maxWidth: 480 }}>
          <input placeholder="Title" value={newIssue.title} onChange={(e) => setNewIssue({ ...newIssue, title: e.target.value })} />
          <input placeholder="Description" value={newIssue.description} onChange={(e) => setNewIssue({ ...newIssue, description: e.target.value })} />
          <select value={newIssue.status} onChange={(e) => setNewIssue({ ...newIssue, status: e.target.value })}>
            <option value="OPEN">OPEN</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="RESOLVED">RESOLVED</option>
          </select>
          <button onClick={createIssue}>Add</button>
        </div>
        <div style={{ color: 'crimson' }}>{issueError}</div>
        <ul>
          {issues.map((i) => (
            <li key={i.id} style={{ display:'grid', gap:8, padding:'6px 0' }}>
              <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                <span>{i.title} [{i.status}]</span>
                <button onClick={() => setEditIssue({ id: i.id, title: i.title, description: i.description || "", status: i.status })}>Edit</button>
                <button onClick={() => deleteIssue(i.id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>

      {/* Modals */}
      <Modal open={!!editIndustry} onClose={() => setEditIndustry(null)} title="Edit Industry">
        {editIndustry && (
          <div style={{ display:'grid', gap:8 }}>
            <label>
              <span>Name</span>
              <input value={editIndustry.name} onChange={(e) => setEditIndustry({ ...editIndustry, name: e.target.value })} />
            </label>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={saveIndustry}>Save</button>
              <button onClick={() => setEditIndustry(null)}>Cancel</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!editMeeting} onClose={() => setEditMeeting(null)} title="Edit Meeting">
        {editMeeting && (
          <div style={{ display:'grid', gap:8 }}>
            <label>
              <span>Title</span>
              <input value={editMeeting.title} onChange={(e) => setEditMeeting({ ...editMeeting, title: e.target.value })} />
            </label>
            <label>
              <span>Date</span>
              <input placeholder="YYYY-MM-DD" value={editMeeting.date} onChange={(e) => setEditMeeting({ ...editMeeting, date: e.target.value })} />
            </label>
            <label>
              <span>Notes</span>
              <input value={editMeeting.notes} onChange={(e) => setEditMeeting({ ...editMeeting, notes: e.target.value })} />
            </label>
            <label>
              <span>Industry</span>
              <select value={editMeeting.industryId} onChange={(e) => setEditMeeting({ ...editMeeting, industryId: e.target.value })}>
                <option value="">No industry</option>
                {industries.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </label>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={saveMeeting}>Save</button>
              <button onClick={() => setEditMeeting(null)}>Cancel</button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={!!editIssue} onClose={() => setEditIssue(null)} title="Edit Issue">
        {editIssue && (
          <div style={{ display:'grid', gap:8 }}>
            <label>
              <span>Title</span>
              <input value={editIssue.title} onChange={(e) => setEditIssue({ ...editIssue, title: e.target.value })} />
            </label>
            <label>
              <span>Description</span>
              <input value={editIssue.description} onChange={(e) => setEditIssue({ ...editIssue, description: e.target.value })} />
            </label>
            <label>
              <span>Status</span>
              <select value={editIssue.status} onChange={(e) => setEditIssue({ ...editIssue, status: e.target.value })}>
                <option value="OPEN">OPEN</option>
                <option value="IN_PROGRESS">IN_PROGRESS</option>
                <option value="RESOLVED">RESOLVED</option>
              </select>
            </label>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={saveIssue}>Save</button>
              <button onClick={() => setEditIssue(null)}>Cancel</button>
            </div>
          </div>
        )}
      </Modal>
      </section>
        </div>
      </main>
    </RoleGate>
  );
}
