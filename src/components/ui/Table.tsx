import React from 'react';

export interface Column<T> {
  key: keyof T | string;
  header: string;
  render?: (value: unknown, row: T, index: number) => React.ReactNode;
}

interface TableProps<T> {
  columns: Column<T>[];
  data: T[];
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
}

function Table<T extends { id: string }>({ columns, data, emptyMessage = 'No data found', onRowClick }: TableProps<T>) {
  const renderValue = (value: unknown): string => {
    if (value === null || value === undefined) return '';
    if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return String(value);
    if (typeof value === 'object') {
      // Handle Firestore Timestamp objects
      if ('seconds' in value && 'nanoseconds' in value) {
        const timestamp = value as { seconds: number; nanoseconds: number };
        const date = new Date(timestamp.seconds * 1000);
        return date.toLocaleDateString('en-IN');
      }
    }
    return '';
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm text-left">
        <thead>
          <tr className="border-b border-gray-100">
            {columns.map((col, i) => (
              <th key={`${String(col.key)}-${i}`} className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-8 text-center text-gray-400">{emptyMessage}</td>
            </tr>
          ) : (
            data.map((row, index) => (
              <tr 
                key={row.id} 
                onClick={() => onRowClick && onRowClick(row)}
                className={`border-b border-gray-50 hover:bg-gray-50 transition-colors ${onRowClick ? 'cursor-pointer' : ''}`}
              >
                {columns.map((col, i) => (
                  <td key={`${String(col.key)}-${i}`} className="px-4 py-3 text-gray-700">
                    {col.render
                      ? col.render(row[col.key as keyof T], row, index)
                      : renderValue(row[col.key as keyof T])}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default Table;
