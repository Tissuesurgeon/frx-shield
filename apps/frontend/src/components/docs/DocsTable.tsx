export function DocsTable({
  title,
  columns,
  rows,
}: {
  title?: string;
  columns: string[];
  rows: Array<Array<string | React.ReactNode>>;
}) {
  return (
    <div className="docs-table not-prose">
      {title && <div className="docs-table-head">{title}</div>}
      <table>
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col}>{col}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j} className={j === 0 ? 'font-medium text-foreground' : undefined}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
