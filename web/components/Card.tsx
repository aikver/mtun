type CardProps = {
  title: string;
  children: React.ReactNode;
  cta?: React.ReactNode;
};

export default function Card({ title, children, cta }: CardProps) {
  return (
    <section className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <h4 style={{ marginTop: 0 }}>{title}</h4>
        {cta && <div style={{ fontSize: 13 }}>{cta}</div>}
      </div>
      {children}
    </section>
  );
}
