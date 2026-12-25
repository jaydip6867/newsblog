"use client";

import { useEffect, useState } from "react";
import { Plus, Table as TableIcon, Trash } from "lucide-react";
import { Modal } from "@/components/panel/Modal";

const DEFAULT_HEAD = ["Feature", "Option A", "Option B"];
const DEFAULT_ROWS = [
  ["Speed", "Fast", "Very fast"],
  ["Price", "Free", "Pro plan"],
];

function sanitizeCell(value: string): string {
  return value.replace(/\|/g, "/").replace(/\r?\n/g, " ").trim();
}

export function TableBuilderModal({
  open,
  onClose,
  onInsert,
}: {
  open: boolean;
  onClose: () => void;
  onInsert: (markdown: string) => void;
}) {
  const [headers, setHeaders] = useState<string[]>(DEFAULT_HEAD);
  const [rows, setRows] = useState<string[][]>(DEFAULT_ROWS);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setError("");
    }
  }, [open]);

  function resetPreset(cols: number, bodyRows: number) {
    setHeaders(Array.from({ length: cols }, (_, i) => `Column ${i + 1}`));
    setRows(
      Array.from({ length: bodyRows }, (_, r) =>
        Array.from({ length: cols }, (_, c) => `Row ${r + 1}, Col ${c + 1}`),
      ),
    );
    setError("");
  }

  function updateHeader(colIdx: number, value: string) {
    setHeaders((prev) => prev.map((cell, i) => (i === colIdx ? value : cell)));
  }

  function updateCell(rowIdx: number, colIdx: number, value: string) {
    setRows((prev) =>
      prev.map((row, r) => (r === rowIdx ? row.map((cell, c) => (c === colIdx ? value : cell)) : row)),
    );
  }

  function addRow() {
    if (rows.length >= 15) return;
    setRows((prev) => [...prev, Array.from({ length: headers.length }, () => "")]);
  }

  function removeRow(rowIdx: number) {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== rowIdx));
  }

  function addColumn() {
    if (headers.length >= 8) return;
    setHeaders((prev) => [...prev, `Column ${prev.length + 1}`]);
    setRows((prev) => prev.map((row) => [...row, ""]));
  }

  function removeColumn(colIdx: number) {
    if (headers.length <= 2) return;
    setHeaders((prev) => prev.filter((_, i) => i !== colIdx));
    setRows((prev) => prev.map((row) => row.filter((_, i) => i !== colIdx)));
  }

  function handleInsert() {
    const cleanHeaders = headers.map((h, i) => sanitizeCell(h) || `Column ${i + 1}`);
    const hasContent = rows.some((row) => row.some((cell) => sanitizeCell(cell).length > 0));
    if (!hasContent) {
      setError("Enter content in at least one cell before inserting the table.");
      return;
    }
    const headerLine = `| ${cleanHeaders.join(" | ")} |`;
    const sepLine = `| ${cleanHeaders.map(() => "---").join(" | ")} |`;
    const bodyLines = rows.map(
      (row) => `| ${row.map((cell) => sanitizeCell(cell) || "—").join(" | ")} |`,
    );
    onInsert([headerLine, sepLine, ...bodyLines].join("\n"));
    setHeaders(DEFAULT_HEAD);
    setRows(DEFAULT_ROWS);
    setError("");
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Insert table"
      description="Build your table visually with rows, columns and headers."
      wide
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[11px] font-semibold text-slate-500">Presets:</span>
            <button
              type="button"
              onClick={() => resetPreset(2, 2)}
              className="rounded-md border border-line bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
            >
              2×2
            </button>
            <button
              type="button"
              onClick={() => resetPreset(3, 3)}
              className="rounded-md border border-line bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
            >
              3×3
            </button>
            <button
              type="button"
              onClick={() => resetPreset(4, 3)}
              className="rounded-md border border-line bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-ink hover:border-brand hover:text-brand"
            >
              4×3
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addColumn}
              disabled={headers.length >= 8}
              className="btn btn-secondary h-8 px-2.5 py-1 text-xs disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add column
            </button>
            <button
              type="button"
              onClick={addRow}
              disabled={rows.length >= 15}
              className="btn btn-secondary h-8 px-2.5 py-1 text-xs disabled:opacity-50"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add row
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-line bg-white">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="bg-slate-50">
                <th className="w-9 border-b border-r border-line px-2 py-2 text-center text-[10px] font-bold uppercase text-slate-400">
                  #
                </th>
                {headers.map((header, colIdx) => (
                  <th key={colIdx} className="min-w-[130px] border-b border-r border-line p-1.5 last:border-r-0">
                    <div className="flex items-center gap-1">
                      <input
                        value={header}
                        onChange={(e) => updateHeader(colIdx, e.target.value)}
                        placeholder={`Header ${colIdx + 1}`}
                        aria-label={`Header column ${colIdx + 1}`}
                        className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs font-bold text-ink focus:border-brand focus:bg-white focus:outline-none"
                      />
                      {headers.length > 2 ? (
                        <button
                          type="button"
                          onClick={() => removeColumn(colIdx)}
                          title={`Remove column ${colIdx + 1}`}
                          aria-label={`Remove column ${colIdx + 1}`}
                          className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash className="h-3 w-3" aria-hidden="true" />
                        </button>
                      ) : null}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="border-b border-line last:border-b-0">
                  <td className="border-r border-line bg-slate-50/60 px-1 py-1.5 text-center">
                    {rows.length > 1 ? (
                      <button
                        type="button"
                        onClick={() => removeRow(rowIdx)}
                        title={`Remove row ${rowIdx + 1}`}
                        aria-label={`Remove row ${rowIdx + 1}`}
                        className="inline-flex h-6 w-6 items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash className="h-3 w-3" aria-hidden="true" />
                      </button>
                    ) : (
                      <span className="text-[10px] text-slate-400">{rowIdx + 1}</span>
                    )}
                  </td>
                  {row.map((cell, colIdx) => (
                    <td key={colIdx} className="border-r border-line p-1.5 last:border-r-0">
                      <input
                        value={cell}
                        onChange={(e) => updateCell(rowIdx, colIdx, e.target.value)}
                        placeholder={`Value`}
                        aria-label={`Row ${rowIdx + 1} column ${colIdx + 1}`}
                        className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-ink focus:border-brand focus:bg-slate-50 focus:outline-none"
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="text-[11px] text-slate-500">
          {headers.length} columns × {rows.length} rows. Rendered cleanly as a responsive HTML table inside the article.
        </p>

        {error ? (
          <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex justify-end gap-2 border-t border-line pt-3">
          <button type="button" onClick={onClose} className="btn btn-secondary text-xs">
            Cancel
          </button>
          <button type="button" onClick={handleInsert} className="btn btn-primary text-xs">
            <TableIcon className="h-3.5 w-3.5" aria-hidden="true" />
            Insert table
          </button>
        </div>
      </div>
    </Modal>
  );
}
