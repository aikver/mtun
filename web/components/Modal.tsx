"use client";
import React, { useEffect } from "react";

type ModalProps = {
  open: boolean;
  title?: string;
  onClose: () => void;
  children: React.ReactNode;
};

export default function Modal({ open, title, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (open) document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div aria-modal="true" role="dialog" style={styles.backdrop} onClick={onClose}>
      <div style={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={{ margin: 0 }}>{title}</h3>
          <button onClick={onClose} aria-label="Close" style={styles.closeBtn}>
            ×
          </button>
        </div>
        <div style={{ paddingTop: 8 }}>{children}</div>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  backdrop: {
    position: "fixed",
    inset: 0,
    background: "rgba(0,0,0,0.4)",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "center",
    zIndex: 1000,
    overflowY: "auto",
    padding: "32px 16px",
  },
  modal: {
    background: "#fff",
    color: "#111",
    borderRadius: 8,
    minWidth: 280,
    width: "min(420px, calc(100vw - 40px))",
    maxHeight: "calc(100vh - 96px)",
    overflowY: "auto",
    padding: 16,
    boxShadow: "0 10px 30px rgba(0,0,0,0.2)",
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    borderBottom: "1px solid #eee",
    paddingBottom: 8,
  },
  closeBtn: {
    fontSize: 20,
    border: "1px solid #ddd",
    borderRadius: 6,
    width: 32,
    height: 32,
    cursor: "pointer",
    background: "#fafafa",
  },
};
