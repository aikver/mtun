"use client";
import { useEffect, useState } from "react";
import RoleGate from "@/components/RoleGate";
import Sidebar from "@/components/Sidebar";
import Card from "@/components/Card";
import PageHeader from "@/components/PageHeader";
import { fetcher } from "@/utils/fetcher";

type Setting = { key: string; value: string };

export default function SaSettings() {
  const [rows, setRows] = useState<Setting[]>([]);
  const [saving, setSaving] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");

  const val = (k: string) => rows.find((r) => r.key === k)?.value || "";
  const setVal = (k: string, v: string) =>
    setRows((prev) => {
      const idx = prev.findIndex((r) => r.key === k);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { key: k, value: v };
        return copy;
      }
      return [...prev, { key: k, value: v }];
    });

  const load = async () => {
    setRows(await fetcher("/admin/settings"));
  };
  useEffect(() => {
    load();
  }, []);

  const save = async (k: string) => {
    setSaving(k);
    try {
      await fetcher("/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: k, value: val(k) }),
      });
      setMessage(`Saved ${k}`);
      setTimeout(() => setMessage(""), 3000);
    } finally {
      setSaving(null);
    }
  };

  const Section = ({
    title,
    description,
    field,
    helper,
    children,
  }: {
    title: string;
    description: string;
    field: string;
    helper?: string;
    children: React.ReactNode;
  }) => (
    <Card title={title}>
      <p style={{ marginTop: 0, color: "#475569" }}>{description}</p>
      <div style={{ display: "grid", gap: 8, maxWidth: 600 }}>{children}</div>
      {helper && <p style={{ fontSize: 12, color: "#94a3b8" }}>{helper}</p>}
      <button onClick={() => save(field)} disabled={saving === field} style={{ marginTop: 8 }}>
        {saving === field ? "Saving…" : "Save"}
      </button>
    </Card>
  );

  return (
    <RoleGate allowed={["SUPER_ADMIN"]}>
      <main style={{ display: "grid", gridTemplateColumns: "220px 1fr", gap: 16 }}>
        <Sidebar />
        <div style={{ display: "grid", gap: 16 }}>
          <PageHeader title="Settings" subtitle="Platform-wide configuration" />
          {message && <Card title="Status"><p style={{ color: "#15803d", margin: 0 }}>{message}</p></Card>}

          <Section
            title="Notifications"
            description="Control email & in-app alerts for university teams."
            field="notifications.enabled"
            helper="Set to false to silence platform notifications temporarily."
          >
            <label>
              Enable notifications
              <select value={val("notifications.enabled") || "false"} onChange={(e) => setVal("notifications.enabled", e.target.value)}>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </label>
          </Section>

          <Section
            title="Backup policy"
            description="Configure the cron expression for nightly backups."
            field="backup.policy"
            helper="Use cron syntax (UTC). Example: 0 3 * * * for daily backups at 03:00 UTC."
          >
            <label>
              Cron / Policy
              <input value={val("backup.policy")} onChange={(e) => setVal("backup.policy", e.target.value)} placeholder="0 3 * * *" />
            </label>
          </Section>

          <Section
            title="SSO (IdP)"
            description="Point to the IdP metadata for SAML-based login."
            field="sso.idp.metadataUrl"
            helper="If left blank, password login remains the default."
          >
            <label>
              Metadata URL
              <input value={val("sso.idp.metadataUrl")} onChange={(e) => setVal("sso.idp.metadataUrl", e.target.value)} placeholder="https://idp.example/metadata" />
            </label>
          </Section>

          <Section
            title="Security"
            description="Harden access with platform-wide MFA."
            field="security.mfa.required"
            helper="Setting to true enforces MFA for every role on next login."
          >
            <label>
              Require MFA
              <select value={val("security.mfa.required") || "false"} onChange={(e) => setVal("security.mfa.required", e.target.value)}>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </label>
          </Section>

          <Section
            title="Public access"
            description="Toggle read-only snapshot for public visitors."
            field="public.readonly"
            helper="When enabled, only Dean-level portals remain reachable for unauthenticated users."
          >
            <label>
              Read-only mode
              <select value={val("public.readonly") || "false"} onChange={(e) => setVal("public.readonly", e.target.value)}>
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </label>
          </Section>
        </div>
      </main>
    </RoleGate>
  );
}
