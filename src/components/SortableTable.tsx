import React, { useId, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react';

export interface ColumnDef<T> {
  key: string;
  header: string;
  type?: 'string' | 'number';
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
  sortValue?: (row: T) => string | number;
  render: (row: T) => React.ReactNode;
  minWidth?: string;
}

interface SortableTableProps<T> {
  caption: string;
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string | number;
  defaultSortKey?: string;
  defaultSortDir?: 'ascending' | 'descending';
  emptyMessage?: string;
  onRowClick?: (row: T) => void;
  maxHeightClass?: string;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

export function SortableTable<T>({
  caption,
  columns,
  data,
  rowKey,
  defaultSortKey,
  defaultSortDir = 'descending',
  emptyMessage = 'No matching records found.',
  onRowClick,
  maxHeightClass,
}: SortableTableProps<T>) {
  const captionId = useId();
  const [sortKey, setSortKey] = useState<string | null>(defaultSortKey ?? null);
  const [sortDir, setSortDir] = useState<'ascending' | 'descending'>(defaultSortDir);
  const [announcement, setAnnouncement] = useState('');

  const sortedData = useMemo(() => {
    if (!sortKey) return data;
    const col = columns.find((c) => c.key === sortKey);
    if (!col || !col.sortValue) return data;

    const factor = sortDir === 'ascending' ? 1 : -1;
    const copy = [...data];
    copy.sort((a, b) => {
      const va = col.sortValue!(a);
      const vb = col.sortValue!(b);
      if (col.type === 'number') {
        return factor * (Number(va) - Number(vb));
      }
      return factor * collator.compare(String(va), String(vb));
    });
    return copy;
  }, [columns, data, sortDir, sortKey]);

  const handleSort = (col: ColumnDef<T>) => {
    const nextDir: 'ascending' | 'descending' =
      sortKey === col.key && sortDir === 'ascending' ? 'descending' : 'ascending';
    setSortKey(col.key);
    setSortDir(nextDir);
    setAnnouncement(`Sorted by ${col.header}, ${nextDir}, ${data.length} rows`);
  };

  return (
    <div>
      <div role="status" className="sr-status">
        {announcement}
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-labelledby={captionId}
        className={`bi-table-region custom-scroll ${maxHeightClass ?? ''}`}
      >
        <table className="bi-table">
          <caption id={captionId} className="sr-status">
            {caption}
          </caption>
          <thead>
            <tr>
              {columns.map((col) => {
                const isSortable = col.sortable !== false && Boolean(col.sortValue);
                const isSorted = sortKey === col.key;
                const alignClass =
                  col.align === 'right'
                    ? 'text-right'
                    : col.align === 'center'
                      ? 'text-center'
                      : 'text-left';

                return (
                  <th
                    key={col.key}
                    scope="col"
                    data-type={col.type ?? 'string'}
                    aria-sort={isSorted ? sortDir : undefined}
                    className={alignClass}
                    style={col.minWidth ? { minWidth: col.minWidth } : undefined}
                  >
                    {isSortable ? (
                      <button
                        type="button"
                        aria-description="Sortable"
                        onClick={() => handleSort(col)}
                        className={
                          col.align === 'right'
                            ? 'justify-end'
                            : col.align === 'center'
                              ? 'justify-center'
                              : 'justify-start'
                        }
                      >
                        <span>{col.header}</span>
                        <span aria-hidden="true" className="inline-flex shrink-0 text-slate-400">
                          {isSorted ? (
                            sortDir === 'ascending' ? (
                              <ArrowUp className="h-3.5 w-3.5 text-amber-600" />
                            ) : (
                              <ArrowDown className="h-3.5 w-3.5 text-amber-600" />
                            )
                          ) : (
                            <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                          )}
                        </span>
                      </button>
                    ) : (
                      col.header
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {sortedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="py-10 text-center text-sm text-slate-500">
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              sortedData.map((row) => (
                <tr
                  key={rowKey(row)}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={onRowClick ? 'cursor-pointer' : undefined}
                >
                  {columns.map((col, idx) => {
                    const alignClass =
                      col.align === 'right'
                        ? 'text-right tabular-nums'
                        : col.align === 'center'
                          ? 'text-center'
                          : 'text-left';
                    if (idx === 0) {
                      return (
                        <th key={col.key} scope="row" className={`font-medium text-slate-900 ${alignClass}`}>
                          {col.render(row)}
                        </th>
                      );
                    }
                    return (
                      <td key={col.key} className={`text-slate-700 ${alignClass}`}>
                        {col.render(row)}
                      </td>
                    );
                  })}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

