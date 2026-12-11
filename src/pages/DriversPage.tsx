import { useMemo } from 'react';
import {
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  ChartOptions,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  TooltipItem,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import { Info } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { useHrData } from '../context/HrDataContext';
import {
  computeDriverStats,
  computeManagerOvertimeStats,
  computeMonthlyExits,
  DRIVER_OPTIONS,
} from '../utils/analytics';
import { averageLinePlugin, getAttritionColor } from '../utils/chartHelpers';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler
);

export function DriversPage() {
  const { filteredRecords, selectionKpis, activeDriver, setActiveDriver, theme } = useHrData();

  const isDark = theme === 'dark';
  const textColor = isDark ? '#e2e8f0' : '#0b1e2d';
  const mutedColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(11,30,45,0.08)';
  const avgLineColor = isDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(11, 30, 45, 0.68)';
  const avgLabelBg = isDark ? 'rgba(11, 30, 45, 0.92)' : 'rgba(255, 255, 255, 0.95)';

  const driverData = useMemo(
    () => computeDriverStats(filteredRecords, activeDriver),
    [filteredRecords, activeDriver]
  );
  const managerOtData = useMemo(
    () => computeManagerOvertimeStats(filteredRecords),
    [filteredRecords]
  );
  const monthlyData = useMemo(() => computeMonthlyExits(filteredRecords), [filteredRecords]);

  const avgRate = selectionKpis.attritionRate;
  const avgLabel = `Avg ${avgRate.toFixed(1)}%`;

  const driverChartData = useMemo(() => {
    const rates = driverData.stats.map((s) => s.rate);
    const minR = rates.length ? Math.min(...rates) : 0;
    const maxR = rates.length ? Math.max(...rates) : 0;
    return {
      labels: driverData.stats.map((s) => s.label),
      datasets: [
        {
          label: 'Attrition Rate %',
          data: driverData.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: driverData.stats.map((s) =>
            getAttritionColor(s.rate, minR, maxR, 0.9)
          ),
          borderRadius: 6,
          barPercentage: 0.64,
        },
      ],
    };
  }, [driverData.stats]);

  const driverOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'bar'>) => {
              const item = driverData.stats[ctx.dataIndex];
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
          suggestedMax: Math.max(40, ...driverData.stats.map((s) => s.rate + 6)),
          grid: { color: gridColor },
          ticks: { color: mutedColor, callback: (val) => `${val}%` },
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor },
        },
      },
    }),
    [driverData.stats, avgRate, avgLineColor, avgLabelBg, textColor, avgLabel, gridColor, mutedColor]
  );

  const managerChartData = useMemo(
    () => ({
      labels: managerOtData.ratings.map((r) => `Rating ${r}`),
      datasets: [
        {
          label: 'On overtime',
          data: managerOtData.onOvertime.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: 'rgba(255, 107, 107, 0.9)',
          borderRadius: 5,
          barPercentage: 0.78,
        },
        {
          label: 'No overtime',
          data: managerOtData.noOvertime.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: 'rgba(76, 201, 240, 0.9)',
          borderRadius: 5,
          barPercentage: 0.78,
        },
      ],
    }),
    [managerOtData]
  );

  const managerOptions: ChartOptions<'bar'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: textColor, boxWidth: 12, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx: TooltipItem<'bar'>) => {
              const stat =
                ctx.datasetIndex === 0
                  ? managerOtData.onOvertime[ctx.dataIndex]
                  : managerOtData.noOvertime[ctx.dataIndex];
              if (!stat) return '';
              return `${ctx.dataset.label}: ${stat.rate.toFixed(1)}% (${stat.exits.toLocaleString()} of ${stat.count.toLocaleString()} left)`;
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
          suggestedMax: 60,
          grid: { color: gridColor },
          ticks: { color: mutedColor, callback: (val) => `${val}%` },
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor },
        },
      },
    }),
    [managerOtData, textColor, avgRate, avgLineColor, avgLabelBg, avgLabel, gridColor, mutedColor]
  );

  const monthlyChartData = useMemo(
    () => ({
      labels: monthlyData.points.map((p) => p.label),
      datasets: [
        {
          label: 'Voluntary exits',
          data: monthlyData.points.map((p) => p.voluntary),
          borderColor: '#ff6b6b',
          backgroundColor: 'rgba(255, 107, 107, 0.16)',
          pointBackgroundColor: '#ff6b6b',
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.3,
          fill: true,
        },
        {
          label: 'Involuntary exits',
          data: monthlyData.points.map((p) => p.involuntary),
          borderColor: '#4cc9f0',
          backgroundColor: 'rgba(76, 201, 240, 0.14)',
          pointBackgroundColor: '#4cc9f0',
          pointRadius: 4,
          pointHoverRadius: 6,
          tension: 0.3,
          fill: true,
        },
      ],
    }),
    [monthlyData.points]
  );

  const monthlyOptions: ChartOptions<'line'> = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'top',
          align: 'end',
          labels: { color: textColor, boxWidth: 12, font: { size: 11 } },
        },
        tooltip: {
          callbacks: {
            afterBody: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined) return '';
              const pt = monthlyData.points[idx];
              return pt ? `Total departures: ${pt.total}` : '';
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          grid: { color: gridColor },
          ticks: { color: mutedColor, precision: 0 },
        },
        x: {
          grid: { display: false },
          ticks: { color: textColor, maxRotation: 40, minRotation: 0 },
        },
      },
    }),
    [monthlyData.points, textColor, gridColor, mutedColor]
  );

  return (
    <PageShell>
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold sunset-gradient-text-light">
          Attrition Drivers & Monthly Trends
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Switch factors using the pill buttons below to compare attrition rates against the selection average, and track exits month by month.
        </p>
      </div>

      {/* Factor Comparison Pill Explorer */}
      <article className="ocean-glass ocean-card-glow p-5 sm:p-6">
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Compare workforce factors
              </p>
              <h2 className="font-display text-base sm:text-xl font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
                {driverData.title}
              </h2>
            </div>

            {driverData.referenceOnly && (
              <div className="inline-flex items-center gap-1.5 text-xs text-[#92400e] dark:text-[#ffc94d] bg-[#ffc94d]/20 border border-[#ffc94d]/40 px-2.5 py-1 rounded-lg self-start shrink-0">
                <Info className="w-3.5 h-3.5 shrink-0" />
                <span>For reference only — leavers & stayers show similar promotion gaps</span>
              </div>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Select attrition factor"
            className="flex flex-wrap gap-2"
          >
            {DRIVER_OPTIONS.map((opt) => {
              const active = activeDriver === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveDriver(opt.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] shadow-sm'
                      : 'bg-slate-100 dark:bg-[#0b1e2d]/85 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-white/10 hover:border-[#4cc9f0]/50'
                  }`}
                >
                  {opt.label}
                  {opt.referenceOnly ? ' (for reference only)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        <div className="h-[290px]">
          <Bar
            data={driverChartData}
            options={driverOptions}
            plugins={[averageLinePlugin]}
          />
        </div>
      </article>

      {/* Manager Rating x Overtime + Monthly Exits Line Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="ocean-glass ocean-card-glow p-5">
          <div className="mb-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Manager Rating (1–5) split by overtime status
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
              {managerOtData.title}
            </h2>
          </div>
          <div className="h-[280px]">
            <Bar
              data={managerChartData}
              options={managerOptions}
              plugins={[averageLinePlugin]}
            />
          </div>
        </article>

        <article className="ocean-glass ocean-card-glow p-5">
          <div className="mb-3">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Monthly exits (1 Apr 2025 – 31 Mar 2026)
            </p>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#0b1e2d] dark:text-white mt-0.5 text-balance">
              {monthlyData.title}
            </h2>
          </div>
          <div className="h-[280px]">
            <Line data={monthlyChartData} options={monthlyOptions} />
          </div>
        </article>
      </div>
    </PageShell>
  );
}
