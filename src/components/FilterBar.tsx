import { RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import { useHrData } from '../context/HrDataContext';
import { FilterState } from '../types/hr';

export function FilterBar() {
  const {
    filters,
    filterOptions,
    setFilter,
    resetFilters,
    records,
    filteredRecords,
  } = useHrData();

  const activeChips: { key: keyof FilterState; label: string; value: string }[] = [];
  if (filters.department !== 'All') {
    activeChips.push({ key: 'department', label: 'Department', value: filters.department });
  }
  if (filters.jobLevel !== 'All') {
    activeChips.push({ key: 'jobLevel', label: 'Job Level', value: filters.jobLevel });
  }
  if (filters.location !== 'All') {
    activeChips.push({ key: 'location', label: 'Location', value: filters.location });
  }
  if (filters.overtime !== 'All') {
    activeChips.push({ key: 'overtime', label: 'Overtime', value: filters.overtime });
  }

  const selectClass =
    'w-full rounded-xl border border-slate-300/90 dark:border-white/15 bg-white dark:bg-[#0b1e2d]/85 px-3 py-2 text-sm text-[#0b1e2d] dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#4cc9f0] transition-colors';

  return (
    <section
      aria-label="Shared workforce filters"
      className="ocean-glass ocean-card-glow p-4 sm:p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-3.5">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#0b1e2d] dark:text-white">
          <SlidersHorizontal className="w-4 h-4 text-[#4cc9f0]" />
          <span>Shared Filters</span>
          <span className="text-xs font-normal text-slate-600 dark:text-slate-300 tabular-nums">
            · {filteredRecords.length.toLocaleString()} of {records.length.toLocaleString()} employees
          </span>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          disabled={activeChips.length === 0}
          className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-300 dark:border-white/15 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div>
          <label
            htmlFor="shared-filter-dept"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
          >
            Department
          </label>
          <select
            id="shared-filter-dept"
            value={filters.department}
            onChange={(e) => setFilter('department', e.target.value)}
            className={selectClass}
          >
            <option value="All">All departments</option>
            {filterOptions.departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="shared-filter-level"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
          >
            Job Level
          </label>
          <select
            id="shared-filter-level"
            value={filters.jobLevel}
            onChange={(e) => setFilter('jobLevel', e.target.value)}
            className={selectClass}
          >
            <option value="All">All job levels</option>
            {filterOptions.jobLevels.map((lvl) => (
              <option key={lvl} value={lvl}>
                {lvl}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="shared-filter-loc"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
          >
            Location
          </label>
          <select
            id="shared-filter-loc"
            value={filters.location}
            onChange={(e) => setFilter('location', e.target.value)}
            className={selectClass}
          >
            <option value="All">All locations</option>
            {filterOptions.locations.map((loc) => (
              <option key={loc} value={loc}>
                {loc}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="shared-filter-ot"
            className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
          >
            Overtime
          </label>
          <select
            id="shared-filter-ot"
            value={filters.overtime}
            onChange={(e) => setFilter('overtime', e.target.value)}
            className={selectClass}
          >
            <option value="All">All overtime statuses</option>
            {filterOptions.overtimes.map((ot) => (
              <option key={ot} value={ot}>
                {ot}
              </option>
            ))}
          </select>
        </div>
      </div>

      {activeChips.length > 0 && (
        <div className="mt-3.5 pt-3 border-t border-slate-200 dark:border-white/10 flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Active:</span>
          {activeChips.map((chip) => (
            <button
              key={chip.key}
              type="button"
              onClick={() => setFilter(chip.key, 'All')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium bg-[#4cc9f0]/15 text-[#0369a1] dark:text-[#4cc9f0] border border-[#4cc9f0]/40 hover:bg-[#4cc9f0]/25 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              aria-label={`Remove ${chip.label} filter ${chip.value}`}
            >
              <span>
                {chip.label}: {chip.value}
              </span>
              <X className="w-3.5 h-3.5" />
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
