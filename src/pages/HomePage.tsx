import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Compass,
  Database,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import { KpiRow } from '../components/KpiRow';
import { PageShell } from '../components/PageShell';
import { useHrData } from '../context/HrDataContext';
import { describeFilters } from '../utils/analytics';

const SECTION_LINKS = [
  {
    to: '/explore',
    title: 'Explore',
    description:
      'Compare attrition across departments, locations, and job levels, and drill down into exit reasons.',
    icon: Compass,
    accent: 'text-[#4cc9f0] bg-[#4cc9f0]/15 border-[#4cc9f0]/30',
  },
  {
    to: '/drivers',
    title: 'Drivers',
    description:
      'Test overtime, pay bands, manager ratings, satisfaction, work-life balance, tenure, and monthly trends.',
    icon: Sliders,
    accent: 'text-[#ffc94d] bg-[#ffc94d]/15 border-[#ffc94d]/30',
  },
  {
    to: '/talent-at-risk',
    title: 'Talent at Risk',
    description:
      'Inspect retention among strong performers (Rating 4–5) and their top three reasons for leaving.',
    icon: Award,
    accent: 'text-[#ff6b6b] bg-[#ff6b6b]/15 border-[#ff6b6b]/30',
  },
  {
    to: '/story',
    title: 'Story & Actions',
    description:
      'Read the rule-based Headline, Context, Insight, and 3 measurable actions, then export PDF or CSV.',
    icon: BookOpen,
    accent: 'text-[#2ee6a8] bg-[#2ee6a8]/15 border-[#2ee6a8]/30',
  },
  {
    to: '/data',
    title: 'Data',
    description:
      'Upload Excel or CSV files, restore built-in data, and review the 21-column dictionary and formulas.',
    icon: Database,
    accent: 'text-[#4cc9f0] bg-[#4cc9f0]/15 border-[#4cc9f0]/30',
  },
];

export function HomePage() {
  const {
    records,
    selectionKpis,
    companyKpis,
    isFiltered,
    filters,
    resetFilters,
    story,
    dataSourceLabel,
  } = useHrData();

  return (
    <PageShell showFilterBar={false} requireData={false}>
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-white/10 bg-gradient-to-br from-[#0e2a40] via-[#10293d] to-[#1a2238] text-white p-6 sm:p-9 lg:p-11 shadow-xl">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[#ff6b6b]/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/3 w-72 h-72 rounded-full bg-[#4cc9f0]/15 blur-3xl"
        />

        <div className="relative max-w-4xl space-y-4">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs sm:text-sm text-slate-300">
            <span className="font-semibold text-[#ffc94d]">
              AttritionLens: HR Attrition Story Desk
            </span>
            <span aria-hidden="true">·</span>
            <span>Period: 1 Apr 2025 – 31 Mar 2026</span>
            <span aria-hidden="true">·</span>
            <span>Source: {dataSourceLabel}</span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-tight text-balance">
            <span className="sunset-gradient-text">
              {records.length > 0
                ? story.headline
                : 'Who is leaving, from where, why, and what to do first.'}
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-200/90 max-w-2xl leading-relaxed">
            {records.length > 0
              ? 'Who is leaving, from where, why, and what to do first — computed directly in your browser with shared filters across every page.'
              : 'Upload your HR Excel or CSV file (or paste records into public/hr_data.csv) to unlock interactive charts, driver diagnostics, and an exportable executive action story.'}
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            {records.length > 0 ? (
              <>
                <Link
                  to="/explore"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] hover:opacity-95 transition-opacity shadow-md whitespace-nowrap"
                >
                  <BarChart3 className="w-4 h-4" />
                  Explore Breakdown
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/story"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 text-white border border-white/20 transition-colors whitespace-nowrap"
                >
                  <BookOpen className="w-4 h-4 text-[#2ee6a8]" />
                  Open Story & Actions
                </Link>
              </>
            ) : (
              <Link
                to="/data"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] hover:opacity-95 transition-opacity shadow-md whitespace-nowrap"
              >
                <Database className="w-4 h-4" />
                Upload HR Dataset
                <ArrowRight className="w-4 h-4" />
              </Link>
            )}
          </div>

          {records.length > 0 && isFiltered && (
            <div className="pt-2 flex flex-wrap items-center gap-3 text-xs text-[#4cc9f0]">
              <span>Active selection: {describeFilters(filters)}</span>
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 underline hover:text-white cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* 5 Animated KPI Cards */}
      {records.length > 0 && (
        <KpiRow
          selectionKpis={selectionKpis}
          companyKpis={companyKpis}
          isFiltered={isFiltered}
        />
      )}

      {/* Navigation Buttons into Each Section */}
      <section aria-label="Story desk sections" className="space-y-3">
        <h2 className="font-display text-lg sm:text-xl font-bold text-[#0b1e2d] dark:text-white">
          Jump into the Story Desk
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {SECTION_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className="ocean-glass ocean-card-glow p-5 flex flex-col justify-between group"
              >
                <div>
                  <span
                    className={`inline-flex items-center justify-center w-10 h-10 rounded-xl border ${item.accent} mb-3`}
                  >
                    <Icon className="w-5 h-5" />
                  </span>
                  <h3 className="font-display text-base font-bold text-[#0b1e2d] dark:text-white group-hover:text-[#0284c7] dark:group-hover:text-[#4cc9f0] transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#0284c7] dark:text-[#4cc9f0]">
                  <span>Open {item.title}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>
    </PageShell>
  );
}
