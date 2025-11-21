"use client";
import { useState } from "react";

type AccordionItemProps = {
  id: string;
  title: string;
  children: React.ReactNode;
};

export function AccordionItem({ id, title, children }: AccordionItemProps) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ borderRadius: 24, overflow: "hidden", border: "1px solid #d7e3f3" }}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        style={{
          width: "100%",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          padding: "18px 28px",
          fontSize: 18,
          color: "#0f172a",
          border: "none",
          background: "#f4f7fb",
          cursor: "pointer",
        }}
        aria-controls={id}
        aria-expanded={open}
      >
        <span>{title}</span>
        <span style={{ fontSize: 18 }}>{open ? "^" : "v"}</span>
      </button>
      {open && (
        <div id={id} style={{ padding: "24px 28px", background: "#fff" }}>
          {children}
        </div>
      )}
    </div>
  );
}

type AccordionProps = {
  items: { id: string; title: string; content: React.ReactNode }[];
};

export default function Accordion({ items }: AccordionProps) {
  return (
    <div style={{ display: "grid", gap: 16 }}>
      {items.map((item) => (
        <AccordionItem key={item.id} id={item.id} title={item.title}>
          {item.content}
        </AccordionItem>
      ))}
    </div>
  );
}
