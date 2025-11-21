"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";

type ModuleCarouselProps<T> = {
  id: string;
  title: string;
  description: string;
  items: T[];
  renderItem: (item: T, index: number) => { node: React.ReactNode; href?: string };
  emptyText?: string;
};

export default function ModuleCarousel<T>({
  id,
  title,
  description,
  items,
  renderItem,
  emptyText = "No items",
}: ModuleCarouselProps<T>) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (items.length === 0) return;
    const el = scrollRef.current;
    if (!el) return;
    const interval = window.setInterval(() => {
      if (!scrollRef.current) return;
      const node = scrollRef.current;
      const next = node.scrollLeft + node.clientWidth;
      const max = node.scrollWidth - node.clientWidth;
      node.scrollTo({
        left: max <= 0 || next > max + 8 ? 0 : next,
        behavior: "smooth",
      });
    }, 5000);
    return () => window.clearInterval(interval);
  }, [items.length]);

  if (items.length === 0) {
    return (
      <section id={id} style={{ margin: "32px auto", padding: "0 16px", maxWidth: 1200 }}>
        <div style={{ textAlign: "center", marginBottom: 8 }}>
          <h2 style={{ margin: "0 0 4px 0", color: "#0A66C2" }}>{title}</h2>
          <p style={{ margin: "0 0 12px 0", color: "#475569" }}>{description}</p>
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            padding: "24px 0",
            color: "#94a3b8",
          }}
        >
          <article style={{ padding: 24, borderRadius: 16, border: "1px dashed #cbd5f5", minWidth: 240, textAlign: "center" }}>
            {emptyText}
          </article>
        </div>
        <div style={{ margin: "24px auto", width: "30%", height: 1, background: "#e2e8f0" }} />
      </section>
    );
  }

  return (
    <section id={id} style={{ margin: "32px auto", padding: "0 16px", maxWidth: 1200 }}>
      <div style={{ textAlign: "center", marginBottom: 8 }}>
        <h2 style={{ margin: "0 0 4px 0", color: "#0A66C2" }}>{title}</h2>
        <p style={{ margin: "0 0 12px 0", color: "#475569" }}>{description}</p>
      </div>
      <div
        ref={scrollRef}
        style={{
          display: "flex",
          gap: 16,
          overflowX: "auto",
          scrollSnapType: "x mandatory",
          paddingBottom: 8,
        }}
      >
        {items.map((item, index) => {
          const { node, href } = renderItem(item, index);
          return (
            <div
              key={`${id}-${index}`}
              style={{
                flex: "0 0 min(320px, calc(100% - 48px))",
                scrollSnapAlign: "start",
              }}
            >
              {href ? (
                <Link href={href} style={{ textDecoration: "none", color: "inherit" }}>
                  {node}
                </Link>
              ) : (
                node
              )}
            </div>
          );
        })}
      </div>
      <div style={{ margin: "24px auto", width: "30%", height: 1, background: "#e2e8f0" }} />
    </section>
  );
}
