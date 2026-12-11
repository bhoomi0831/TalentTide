import { useEffect, useMemo, useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ChartEvent,
  ChartOptions,
  Legend,
  LinearScale,
  Tooltip,
  TooltipItem,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { X } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { useHrData } from '../context/HrDataContext';
import {
  computeDeptOrLocationStats,
  computeExitReasons,
  computeJobLevelStats,
  computeReasonDrilldown,
} from '../utils/analytics';
import {
  averageLinePlugin,
  DOUGHNUT_PALETTE,
  doughnutCenterPlugin,
  getAttritionColor,
} from '../utils/chartHelpers';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

export function ExplorePage() {
  const {
    filteredRecords,
    selectionKpis,
    filters,
    toggleChartFilter,
    deptOrLocMode,
    setDeptOrLocMode,
    theme,
  } = useHrData();

  const [selectedReason, setSelectedReason] = useState<string | null>(null);
  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isDark = theme === 'dark';
  const textColor = isDark ? '#e2e8f0' : '#0b1e2d';
  const mutedColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,30,45,0.08)';
  const selectedBorder = isDark ? '#ffffff' : '#0b1e2d';
  const avgLineColor = isDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(11, 30, 45, 0.68)';
  const avgLabelBg = isDark ? 'rgba(11, 30, 45, 0.92)' : 'rgba(255, 255, 255, 0.95)';

  const deptOrLoc = useMemo(
    () => computeDeptOrLocationStats(filteredRecords, deptOrLocMode),
    [filteredRecords, deptOrLocMode]
  );
  const jobLevelData = useMemo(() => computeJobLevelStats(filteredRecords), [filteredRecords]);
  const exitReasonsData = useMemo(() => computeExitReasons(filteredRecords), [filteredRecords]);

  useEffect(() => {
    if (
      selectedReason &&
      !exitReasonsData.reasons.some((r) => r.reason === selectedReason)
    ) {
      setSelectedReason(null);
    }
  }, [exitReasonsData.reasons, selectedReason]);

  const reasonDrilldown = useMemo(() => {
    if (!selectedReason) return null;
    return computeReasonDrilldown(filteredRecords, selectedReason);
  }, [filteredRecords, selectedReason]);

  const avgRate = selectionKpis.attritionRate;
  const avgLabel = `Avg ${avgRate.toFixed(1)}%`;

  const deptLocChartData = useMemo(() => {
    const rates = deptOrLoc.stats.map((s) => s.rate);
    const minR = rates.length ? Math.min(...rates) : 0;
    const maxR = rates.length ? Math.max(...rates) : 0;
    const activeSelection =
      deptOrLocMode === 'department' ? filters.department : filters.location;

    return {
      labels: deptOrLoc.stats.map((s) => s.label),
      datasets: [
        {
          label: 'Attrition Rate %',
          data: deptOrLoc.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: deptOrLoc.stats.map((s) =>
            getAttritionColor(s.rate, minR, maxR, 0.9)
          ),
          borderColor: deptOrLoc.stats.map((s) =>
            activeSelection === s.key ? selectedBorder : 'transparent'
          ),
          borderWidth: deptOrLoc.stats.map((s) => (activeSelection === s.key ? 3 : 0)),
          borderRadius: 6,
          barPercentage: 0.72,
        },
      ],
    };
  }, [deptOrLoc.stats, deptOrLocMode, filters.department, filters.location, selectedBorder]);

  const deptLocOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      onHover: (event: ChartEvent, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (target) target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
      },
      onClick: (_event, elements) => {
        if (!elements.length) return;
        const item = deptOrLoc.stats[elements[0].index];
        if (item) toggleChartFilter(deptOrLocMode, item.key);
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'bar'>) => {
              const item = deptOrLoc.stats[ctx.dataIndex];
              if (!item) return '';
              return `${item.rate.toFixed(1)}% (${item.exits.toLocaleString()} of ${item.count.toLocaleString()} left)`;
            },
          },
        },
        averageLine: {
          value: avgRate,
          orientation: 'vertical',
          lineColor: avgLineColor,
          labelBg: avgLabelBg,
          labelColor: textColor,
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        x: {
          beginAtZero: true,
          suggestedMax: Math.max(40, ...deptOrLoc.stats.map((s) => s.rate + 5)),
          grid: { color: gridColor },
          ticks: { color: mutedColor, callback: (val) => `${val}%` },
        },
        y: {
          grid: { display: false },
          ticks: { color: textColor, font: { weight: 500 } },
        },
      },
    }),
    [
      deptOrLoc.stats,
      deptOrLocMode,
      toggleChartFilter,
      avgRate,
      avgLineColor,
      avgLabelBg,
      textColor,
      avgLabel,
      gridColor,
      mutedColor,
    ]
  );

  const jobLevelChartData = useMemo(() => {
    const rates = jobLevelData.stats.map((s) => s.rate);
    const minR = rates.length ? Math.min(...rates) : 0;
    const maxR = rates.length ? Math.max(...rates) : 0;

    return {
      labels: jobLevelData.stats.map((s) => s.label),
      datasets: [
        {
          label: 'Attrition Rate %',
          data: jobLevelData.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: jobLevelData.stats.map((s) =>
            getAttritionColor(s.rate, minR, maxR, 0.9)
          ),
          borderColor: jobLevelData.stats.map((s) =>
            filters.jobLevel === s.key ? selectedBorder : 'transparent'
          ),
          borderWidth: jobLevelData.stats.map((s) => (filters.jobLevel === s.key ? 3 : 0)),
          borderRadius: 6,
          barPercentage: 0.62,
        },
      ],
    };
  }, [jobLevelData.stats, filters.jobLevel, selectedBorder]);

  const jobLevelOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      onHover: (event: ChartEvent, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (target) target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
      },
      onClick: (_event, elements) => {
        if (!elements.length) return;
        const item = jobLevelData.stats[elements[0].index];
        if (item) toggleChartFilter('jobLevel', item.key);
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'bar'>) => {
              const item = jobLevelData.stats[ctx.dataIndex];
              if (!item) return '';
              return `${item.rate.toFixed(1)}% (${item.exits.toLocaleString()} of ${item.count.toLocaleString()} left)`;
            },
          },
        },
        averageLine: {
          value: avgRate,
          orientation: 'horizontal',
          lineColor: avgLineColor,
          labelBg: avgLabelBg,
          labelColor: textColor,
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax: Math.max(40, ...jobLevelData.stats.map((s) => s.rate + 6)),
          grid: { color: gridColor },
          ticks: { color: mutedColor, callback: (val) => `${val}%` },
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor, font: { weight: 500 } },
        },
      },
    }),
    [
      jobLevelData.stats,
      toggleChartFilter,
      avgRate,
      avgLineColor,
      avgLabelBg,
      textColor,
      avgLabel,
      gridColor,
      mutedColor,
    ]
  );

  const doughnutData = useMemo(
    () => ({
      labels: exitReasonsData.reasons.map((r) => r.reason),
      datasets: [
        {
          data: exitReasonsData.reasons.map((r) => r.count),
          backgroundColor: exitReasonsData.reasons.map(
            (_, idx) => DOUGHNUT_PALETTE[idx % DOUGHNUT_PALETTE.length]
          ),
          borderColor: exitReasonsData.reasons.map((r) =>
            selectedReason === r.reason
              ? selectedBorder
              : isDark
              ? '#10293d'
              : '#ffffff'
          ),
          borderWidth: exitReasonsData.reasons.map((r) =>
            selectedReason === r.reason ? 3 : 2
          ),
          hoverOffset: 8,
        },
      ],
    }),
    [exitReasonsData.reasons, selectedReason, selectedBorder, isDark]
  );

  const doughnutOptions: ChartOptions<'doughnut'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: '64%',
      onHover: (event: ChartEvent, elements) => {
        const target = event.native?.target as HTMLElement | null;
        if (target) target.style.cursor = elements.length > 0 ? 'pointer' : 'default';
      },
      onClick: (_event, elements) => {
        if (!elements.length) return;
        const item = exitReasonsData.reasons[elements[0].index];
        if (item) {
          setSelectedReason((prev) => (prev === item.reason ? null : item.reason));
        }
      },
      plugins: {
        legend: {
          position: isMobile ? 'bottom' : 'right',
          labels: { color: textColor, boxWidth: 12, padding: 12, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'doughnut'>) => {
              const item = exitReasonsData.reasons[ctx.dataIndex];
              if (!item) return '';
              return `${item.reason}: ${item.count.toLocaleString()} exits (${item.share.toFixed(1)}%)`;
            },
          },
        },
        doughnutCenter: {
          total: exitReasonsData.totalExits,
          label: 'Total exits',
          valueColor: isDark ? '#ffffff' : '#0b1e2d',
          labelColor: mutedColor,
        },
      } as Record<string, unknown>,
    }),
    [exitReasonsData.reasons, exitReasonsData.totalExits, isMobile, textColor, isDark, mutedColor]
  );

  return (
    <PageShell>
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold sunset-gradient-text-light">
          Explore Where & Why Employees Leave
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Click any bar in Department, Location, or Job Level to filter across the app. Click any exit-reason slice to drill down.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Dept / Location Bar */}
        <article className="ocean-glass ocean-card-glow p-5">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Click a bar to toggle filter
              </p>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
                {deptOrLoc.title}
              </h2>
            </div>

            <div
              role="group"
              aria-label="Switch between Department and Location"
              className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-[#0b1e2d] border border-slate-200 dark:border-white/15 self-start shrink-0"
            >
              <button
                type="button"
                onClick={() => setDeptOrLocMode('department')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  deptOrLocMode === 'department'
                    ? 'bg-[#4cc9f0] text-[#0b1e2d]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0b1e2d] dark:hover:text-white'
                }`}
              >
                Department
              </button>
              <button
                type="button"
                onClick={() => setDeptOrLocMode('location')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  deptOrLocMode === 'location'
                    ? 'bg-[#4cc9f0] text-[#0b1e2d]'
                    : 'text-slate-600 dark:text-slate-300 hover:text-[#0b1e2d] dark:hover:text-white'
                }`}
              >
                Location
              </button>
            </div>
          </div>

          <div className="h-[290px]">
            <Bar
              data={deptLocChartData}
              options={deptLocOptions}
              plugins={[averageLinePlugin]}
            />
          </div>
        </article>

        {/* Job Level Column Chart */}
        <article className="ocean-glass ocean-card-glow p-5">
          <div className="mb-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Job Level (L1 Entry to L4 Senior Manager) · Click a bar to toggle filter
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
              {jobLevelData.title}
            </h2>
          </div>

          <div className="h-[290px]">
            <Bar
              data={jobLevelChartData}
              options={jobLevelOptions}
              plugins={[averageLinePlugin]}
            />
          </div>
        </article>
      </div>

      {/* Exit Reasons Doughnut + Drill-down */}
      <article className="ocean-glass ocean-card-glow p-5 sm:p-6">
        <div className="mb-4">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Exit reasons among leavers · Click any slice for department, level, and strong-performer breakdown
          </p>
          <h2 className="font-display text-base sm:text-xl font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
            {exitReasonsData.title}
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className={reasonDrilldown ? 'lg:col-span-7 h-[280px]' : 'lg:col-span-12 h-[300px]'}>
            {exitReasonsData.totalExits === 0 ? (
              <div className="h-full flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
                No exits in this selection.
              </div>
            ) : (
              <Doughnut
                data={doughnutData}
                options={doughnutOptions}
                plugins={[doughnutCenterPlugin]}
              />
            )}
          </div>

          {reasonDrilldown && (
            <div className="lg:col-span-5 rounded-2xl border border-[#4cc9f0]/35 bg-[#4cc9f0]/10 p-4 sm:p-5">
              <div className="flex items-start justify-between gap-2 mb-3">
                <div>
                  <h3 className="font-display text-base font-bold text-[#0b1e2d] dark:text-white">
                    {reasonDrilldown.reason}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-300 tabular-nums mt-0.5">
                    {reasonDrilldown.count.toLocaleString()} exits ·{' '}
                    {reasonDrilldown.share.toFixed(1)}% of exits ·{' '}
                    {reasonDrilldown.strongPerformerCount.toLocaleString()} strong performers (
                    {reasonDrilldown.strongPerformerShare.toFixed(1)}%)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedReason(null)}
                  className="p-1 rounded-lg hover:bg-slate-200/70 dark:hover:bg-white/10 text-slate-600 dark:text-slate-300 cursor-pointer"
                  aria-label="Close reason details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-semibold text-[#0b1e2d] dark:text-white mb-1.5">
                    Top 3 Departments
                  </div>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300 tabular-nums">
                    {reasonDrilldown.topDepartments.map((d) => (
                      <li key={d.label} className="flex justify-between gap-2">
                        <span className="truncate">{d.label}</span>
                        <span className="font-mono-tabular font-semibold">{d.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <div className="font-semibold text-[#0b1e2d] dark:text-white mb-1.5">
                    Top Job Levels
                  </div>
                  <ul className="space-y-1 text-slate-700 dark:text-slate-300 tabular-nums">
                    {reasonDrilldown.topJobLevels.map((l) => (
                      <li key={l.label} className="flex justify-between gap-2">
                        <span className="truncate">{l.label}</span>
                        <span className="font-mono-tabular font-semibold">{l.count}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </article>
    </PageShell>
  );
}
