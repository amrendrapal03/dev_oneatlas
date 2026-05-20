export interface DataTableColumn<TData> {
  accessorKey: keyof TData | string;
  header: string;
}

export function DataTable<TData extends Record<string, unknown>>({
  columns,
  data,
}: {
  columns: DataTableColumn<TData>[];
  data: TData[];
}) {
  return (
    <div className="overflow-hidden rounded-md border bg-white">
      <table className="w-full text-sm">
        <thead className="bg-muted/40 text-left">
          <tr>
            {columns.map((column) => (
              <th key={String(column.accessorKey)} className="px-4 py-3 font-medium">
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={String(row.id ?? index)} className="border-t">
              {columns.map((column) => (
                <td key={String(column.accessorKey)} className="px-4 py-3">
                  {String(row[column.accessorKey] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
