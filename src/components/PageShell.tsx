import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, Database, FileSpreadsheet, RotateCcw, Upload, X } from 'lucide-react';
import { useHrData } from '../context/HrDataContext';
import { FilterBar } from './FilterBar';

interface PageShellProps {
  children: React.ReactNode;
  showFilterBar?: boolean;
  requireData?: boolean;
}

export function PageShell({
  children,
  showFilterBar = true,
  requireData = true,
}: PageShellProps) {
  const {
    isLoading,
    records,
    filteredRecords,
    errorMsg,
    clearError,
    resetFilters,
    uploadFile,
    loadBuiltInData,
    dataSourceLabel,
  } = useHrData();

  const handleQuickUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
    e.target.value = '';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6"
    >
      {errorMsg && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-[#ff6b6b]/50 bg-[#ff6b6b]/15 px-4 py-3.5 text-sm text-[#991b1b] dark:text-[#ffd6d6]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 text-[#ff6b6b] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Data validation issue</p>
              <p className="mt-0.5 text-xs sm:text-sm">{errorMsg}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={clearError}
            className="p-1 rounded-md hover:bg-[#ff6b6b]/20 transition-colors cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {isLoading ? (
        <div className="ocean-glass p-10 text-center">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Loading workforce data from {dataSourceLabel}...
          </p>
        </div>
      ) : requireData && records.length === 0 ? (
        <div className="ocean-glass p-7 sm:p-10 text-center max-w-2xl mx-auto">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-[#ff6b6b]/20 via-[#ffc94d]/20 to-[#4cc9f0]/20 text-[#4cc9f0] mb-4">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#0b1e2d] dark:text-white">
            Upload your HR dataset to begin
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            <code className="font-mono-tabular text-xs px-1.5 py-0.5 rounded bg-slate-200/70 dark:bg-white/10">
              public/hr_data.csv
            </code>{' '}
            currently contains only the header row. Upload an <span className="font-semibold">.xlsx</span> or{' '}
            <span className="font-semibold">.csv</span> file, or visit the{' '}
            <Link to="/data" className="text-[#0284c7] dark:text-[#4cc9f0] underline font-medium">
              Data page
            </Link>{' '}
            to review the 21-column dictionary.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] hover:opacity-95 shadow-md transition-opacity cursor-pointer">
              <Upload className="w-4 h-4" />
              <span>Upload .xlsx / .csv</span>
              <input
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleQuickUpload}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={() => void loadBuiltInData()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <Database className="w-4 h-4" />
              Reload built-in CSV
            </button>
          </div>
        </div>
      ) : (
        <>
          {showFilterBar && records.length > 0 && <FilterBar />}
          {requireData && filteredRecords.length === 0 ? (
            <div className="ocean-glass p-8 sm:p-12 text-center">
              <h2 className="font-display text-lg font-bold text-[#0b1e2d] dark:text-white">
                No employees match the current filters
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                Try clearing one of the active filters or resetting all filters to view your workforce.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-[#4cc9f0] text-[#0b1e2d] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reset all filters
              </button>
            </div>
          ) : (
            children
          )}
        </>
      )}
    </motion.div>
  );
}
