type Row = Record<string, string | number | null | undefined>;

export default function Table({ rows }: { rows: Row[] }) {
  if (!rows?.length) return <p>No data</p>;
  const headers = Object.keys(rows[0]);
  return (
    <table style={{ borderCollapse: 'collapse', width: '100%' }}>
      <thead>
        <tr>
          {headers.map((h) => (
            <th key={h} style={{ textAlign: 'left', borderBottom: '1px solid #ddd', padding: 8 }}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {headers.map((h) => (
              <td key={h} style={{ borderBottom: '1px solid #f0f0f0', padding: 8 }}>{String(r[h] ?? '')}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

