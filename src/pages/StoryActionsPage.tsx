import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { StoryPanel } from '../components/StoryPanel';
import { useHrData } from '../context/HrDataContext';

export function StoryActionsPage() {
  const { story, downloadCsv, downloadPdf, isExportingPdf, filteredRecords } = useHrData();

  return (
    <PageShell>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold sunset-gradient-text-light">
            Story & Recommended Actions
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Rule-based narrative computed directly from your filtered workforce data, with measurable next steps and executive exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={filteredRecords.length === 0}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold border border-slate-300 dark:border-white/15 bg-white/80 dark:bg-white/5 text-[#0b1e2d] dark:text-white hover:border-[#4cc9f0] disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-4 h-4 text-[#2ee6a8]" />
            Download filtered data (CSV)
          </button>

          <button
            type="button"
            onClick={() => void downloadPdf()}
            disabled={filteredRecords.length === 0 || isExportingPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] hover:opacity-95 disabled:opacity-45 shadow-md transition-opacity cursor-pointer whitespace-nowrap"
          >
            {isExportingPdf ? (
              <Download className="w-4 h-4 animate-bounce" />
            ) : (
              <FileText className="w-4 h-4" />
            )}
            {isExportingPdf ? 'Building PDF...' : 'Download story (PDF)'}
          </button>
        </div>
      </div>

      <StoryPanel story={story} />
    </PageShell>
  );
}
