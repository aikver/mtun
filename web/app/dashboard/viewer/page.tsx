"use client";
import { useEffect, useState } from "react";
import { fetcher } from "@/utils/fetcher";
import Card from "@/components/Card";
import Sidebar from "@/components/Sidebar";
import RoleGate from "@/components/RoleGate";
import PageHeader from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";

type Summary = {
  totals: { industriesCount: number; meetingsCount: number; issuesCount: number };
  issuesByStatus: { OPEN: number; IN_PROGRESS: number; RESOLVED: number };
  recentMeetings: { id: string; title: string; date?: string | null; industry?: { id: string; name: string } | null }[];
};

export default function ViewerPage() {
  const { t, fDate, fNumber } = useI18n();
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        setLoading(true);
        setSummary(await fetcher("/reports/summary"));
      } catch (e: any) {
        setError(e?.message || "Failed to load summary");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  return (
    <RoleGate allowed={["VIEWER"]}>
      <main style={{ display:'grid', gridTemplateColumns:'220px 1fr', gap:16 }}>
        <Sidebar />
        <div style={{ display:'grid', gap: 16 }}>
        <PageHeader title={t('viewer')} subtitle="Published meetings and summaries" />
        {loading && <p>{t('loading')}</p>}
        {error && <p style={{ color:'crimson' }}>{error}</p>}
        {summary && (
          <>
            <div style={{ display:'grid', gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
              <Card title={t('industries')}><strong>{fNumber(summary.totals.industriesCount)}</strong></Card>
              <Card title={t('meetings')}><strong>{fNumber(summary.totals.meetingsCount)}</strong></Card>
              <Card title={t('issues')}><strong>{fNumber(summary.totals.issuesCount)}</strong></Card>
            </div>
            <Card title={t('recent_meetings')}>
              {summary.recentMeetings.length === 0 ? (
                <p>{t('no_recent_meetings')}</p>
              ) : (
                <ul>
                  {summary.recentMeetings.map((m) => (
                    <li key={m.id}>{m.title} {m.date ? `(${fDate(m.date)})` : ''}</li>
                  ))}
                </ul>
              )}
            </Card>
          </>
        )}
        </div>
      </main>
    </RoleGate>
  );
}
