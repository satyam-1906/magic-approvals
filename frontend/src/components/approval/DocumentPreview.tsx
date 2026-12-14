import { useState } from 'react';
import {
  ArrowsOut,
  CaretLeft,
  CaretRight,
  FilePdf,
  MagnifyingGlassMinus,
  MagnifyingGlassPlus,
  X,
} from '@phosphor-icons/react';
import type { ApprovalDocument } from '../../types/models';

interface DocumentPreviewProps {
  document: ApprovalDocument;
}

const ZOOM_LEVELS = [0.75, 0.9, 1, 1.15, 1.3];

export function DocumentPreview({ document }: DocumentPreviewProps) {
  const [pageIndex, setPageIndex] = useState(0);
  const [zoomIndex, setZoomIndex] = useState(2); // 1.0x default
  const [fitWidth, setFitWidth] = useState(true);
  const [fullscreen, setFullscreen] = useState(false);

  const page = document.pages[pageIndex] ?? document.pages[0];
  const zoom = ZOOM_LEVELS[zoomIndex];

  const handlePrev = () => setPageIndex((i) => Math.max(0, i - 1));
  const handleNext = () =>
    setPageIndex((i) => Math.min(document.pages.length - 1, i + 1));

  const handleZoomOut = () => {
    setFitWidth(false);
    setZoomIndex((z) => Math.max(0, z - 1));
  };

  const handleZoomIn = () => {
    setFitWidth(false);
    setZoomIndex((z) => Math.min(ZOOM_LEVELS.length - 1, z + 1));
  };

  const DocumentSheet = () => (
    <div
      className="mx-auto bg-white text-[#17212B] shadow-[0_2px_12px_rgba(23,33,43,0.08)] border border-[#DCE3EC] rounded-lg transition-transform duration-150 origin-top"
      style={{
        width: fitWidth ? '100%' : `${Math.round(680 * zoom)}px`,
        maxWidth: fitWidth ? '720px' : 'none',
      }}
    >
      {/* Institutional Header */}
      <div className="border-b border-[#E4EAF0] px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold tracking-wider text-[#526170] uppercase">
          <span>{document.institutionHeader}</span>
          <span className="tabular-nums">{document.documentCode}</span>
        </div>
        <h4 className="mt-2 text-lg font-semibold tracking-tight text-[#17212B]">
          {document.documentTitle}
        </h4>
        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526170]">
          <span>{page.heading}</span>
          <span className="tabular-nums text-[#7C8996]">
            Page {page.pageNumber} of {document.pageCount}
          </span>
        </div>
      </div>

      {/* Document Body */}
      <div className="space-y-6 px-6 py-6 sm:px-8 text-[13.5px] leading-relaxed">
        {page.sections.map((section, idx) => (
          <section key={idx} className="space-y-2.5">
            <h5 className="text-xs font-semibold uppercase tracking-wide text-[#3457D5]">
              {section.title}
            </h5>

            {section.keyValues && (
              <dl className="divide-y divide-[#EEF2F6] rounded-lg border border-[#E4EAF0] bg-[#FAFBFD]">
                {section.keyValues.map((kv, kIdx) => (
                  <div
                    key={kIdx}
                    className="grid grid-cols-1 gap-1 px-3.5 py-2 sm:grid-cols-3 sm:gap-4"
                  >
                    <dt className="text-xs font-medium text-[#526170]">
                      {kv.label}
                    </dt>
                    <dd className="text-xs font-medium text-[#17212B] sm:col-span-2">
                      {kv.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}

            {section.body && (
              <div className="space-y-2 text-[#2C3A47]">
                {section.body.map((para, pIdx) => (
                  <p key={pIdx}>{para}</p>
                ))}
              </div>
            )}

            {section.tableRows && (
              <div className="overflow-x-auto rounded-lg border border-[#E4EAF0]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F7FA] text-[#526170]">
                    <tr>
                      <th className="px-3.5 py-2 font-semibold">Item</th>
                      <th className="px-3.5 py-2 font-semibold">Specification</th>
                      {section.tableRows.some((r) => r.amount) && (
                        <th className="px-3.5 py-2 text-right font-semibold">
                          Estimate
                        </th>
                      )}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF2F6]">
                    {section.tableRows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        <td className="px-3.5 py-2 font-medium text-[#17212B]">
                          {row.item}
                        </td>
                        <td className="px-3.5 py-2 text-[#526170]">
                          {row.detail}
                        </td>
                        {section.tableRows?.some((r) => r.amount) && (
                          <td className="px-3.5 py-2 text-right font-medium tabular-nums text-[#17212B]">
                            {row.amount ?? '—'}
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {/* Document Footer */}
      <div className="flex items-center justify-between border-t border-[#E4EAF0] bg-[#FAFBFD] px-6 py-3 text-[11px] text-[#7C8996] rounded-b-lg">
        <span>Original Source Requisition (Read-Only Sample)</span>
        <span className="tabular-nums">
          Page {page.pageNumber} / {document.pageCount}
        </span>
      </div>
    </div>
  );

  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)] overflow-hidden">
      {/* Metadata Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
            <FilePdf size={19} weight="duotone" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate text-sm font-semibold text-[var(--ink)]">
                {document.filename}
              </h3>
              <span className="hidden sm:inline-flex rounded-md border border-[var(--line)] bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                Source Document
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[var(--ink-muted)]">
              {document.fileType} · {document.pageCount} pages · Uploaded{' '}
              {document.uploadedAt} by {document.uploadedBy}
            </p>
          </div>
        </div>

        {/* Viewer Controls */}
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] p-0.5">
            <button
              type="button"
              onClick={handlePrev}
              disabled={pageIndex === 0}
              aria-label="Previous document page"
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-40 transition"
            >
              <CaretLeft size={14} weight="bold" />
            </button>
            <span className="px-2 text-xs font-medium tabular-nums text-[var(--ink)]">
              {pageIndex + 1} / {document.pageCount}
            </span>
            <button
              type="button"
              onClick={handleNext}
              disabled={pageIndex === document.pages.length - 1}
              aria-label="Next document page"
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-40 transition"
            >
              <CaretRight size={14} weight="bold" />
            </button>
          </div>

          <div className="inline-flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] p-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={!fitWidth && zoomIndex === 0}
              aria-label="Zoom out"
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-40 transition"
            >
              <MagnifyingGlassMinus size={14} />
            </button>
            <span className="px-1.5 text-xs font-medium tabular-nums text-[var(--ink)]">
              {fitWidth ? 'Fit' : `${Math.round(zoom * 100)}%`}
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={!fitWidth && zoomIndex === ZOOM_LEVELS.length - 1}
              aria-label="Zoom in"
              className="rounded-md p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface)] disabled:opacity-40 transition"
            >
              <MagnifyingGlassPlus size={14} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setFitWidth(true)}
            className={`h-8 rounded-lg border px-2.5 text-xs font-medium transition ${
              fitWidth
                ? 'border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
            }`}
          >
            Fit width
          </button>

          <button
            type="button"
            onClick={() => setFullscreen(true)}
            aria-label="Open fullscreen document preview"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:text-[var(--ink)] transition"
          >
            <ArrowsOut size={15} />
          </button>
        </div>
      </div>

      {/* Muted Preview Frame */}
      <div className="overflow-x-auto bg-[var(--surface-subtle)] p-4 sm:p-6">
        <DocumentSheet />
      </div>

      {/* Fullscreen Modal */}
      {fullscreen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Fullscreen document preview"
        >
          <div className="liquid-glass-strong flex items-center justify-between px-5 py-3">
            <div className="text-sm font-semibold text-[var(--ink)]">
              {document.filename} — Page {pageIndex + 1} of {document.pageCount}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                disabled={pageIndex === 0}
                className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={pageIndex === document.pages.length - 1}
                className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-xs font-medium text-[var(--ink)] disabled:opacity-40"
              >
                Next
              </button>
              <button
                type="button"
                onClick={() => setFullscreen(false)}
                aria-label="Close fullscreen preview"
                className="rounded-lg p-1.5 text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
              >
                <X size={18} />
              </button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-6">
            <DocumentSheet />
          </div>
        </div>
      )}
    </div>
  );
}
