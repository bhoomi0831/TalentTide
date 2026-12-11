import { useMemo } from 'react';
import { Award, TrendingDown, UserCheck, UserMinus } from 'lucide-react';
import { CountUpNumber } from '../components/CountUpNumber';
import { PageShell } from '../components/PageShell';
import { useHrData } from '../context/HrDataContext';
import {
  computeDeptOrLocationStats,
  computeJobLevelStats,
  computeStrongPerformers,
} from '../utils/analytics';

export function TalentAtRiskPage() {
  const { filteredRecords, selectionKpis } = useHrData();

  const strong = useMemo(() => computeStrongPerformers(filteredRecords), [filteredRecords]);
  const strongRecords = useMemo(
    () => filteredRecords.filter((r) => r.Performance_Rating >= 4),
    [filteredRecords]
  );
  const strongByDept = useMemo(
    () => computeDeptOrLocationStats(strongRecords, 'department').stats,
    [strongRecords]
  );
  const strongByLevel = useMemo(
    () => computeJobLevelStats(strongRecords).stats,
    [strongRecords]
  );

  const maxReasonCount = Math.max(1, ...strong.topReasons.map((r) => r.count));
  const rateDelta = strong.attritionRate - selectionKpis.attritionRate;

  const barGradients = [
    'from-[#ff6b6b] to-[#ffc94d]',
    'from-[#ffc94d] to-[#4cc9f0]',
    'from-[#4cc9f0] to-[#2ee6a8]',
  ];

  return (
    <PageShell>
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold sunset-gradient-text-light">
          Talent at Risk · Strong Performers (Rating 4–5)
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Examine retention among top-rated employees, compare their attrition against the overall selection, and inspect their top three exit reasons.
        </p>
      </div>

      {/* Summary KPI cards for Strong Performers */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="ocean-glass ocean-card-glow p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              Strong Performers
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#4cc9f0]/20 text-[#0284c7] dark:text-[#4cc9f0]">
              <UserCheck className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
            <CountUpNumber value={strong.count} decimals={0} />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {selectionKpis.headcount > 0
              ? `${((strong.count / selectionKpis.headcount) * 100).toFixed(1)}% of selection`
              : '0.0% of selection'}
          </p>
        </div>

        <div className="ocean-glass ocean-card-glow p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              Strong Performer Exits
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff6b6b]/20 text-[#dc2626] dark:text-[#ff6b6b]">
              <UserMinus className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
            <CountUpNumber value={strong.exits} decimals={0} />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {strong.voluntaryExits.toLocaleString()} voluntary exits
          </p>
        </div>

        <div className="ocean-glass ocean-card-glow p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              Attrition Rate
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#ffc94d]/25 text-[#b45309] dark:text-[#ffc94d]">
              <TrendingDown className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
            <CountUpNumber value={strong.attritionRate} decimals={1} suffix="%" />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {rateDelta >= 0 ? `+${rateDelta.toFixed(1)}` : rateDelta.toFixed(1)} pts vs selection ({selectionKpis.attritionRate.toFixed(1)}%)
          </p>
        </div>

        <div className="ocean-glass ocean-card-glow p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
              Voluntary Share
            </span>
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2ee6a8]/20 text-[#047857] dark:text-[#2ee6a8]">
              <Award className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
            <CountUpNumber value={strong.voluntaryShare} decimals={1} suffix="%" />
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            Selection voluntary share: {selectionKpis.voluntaryShare.toFixed(1)}%
          </p>
        </div>
      </div>

      {/* Comparison Table & Top 3 Exit Reasons */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="ocean-glass ocean-card-glow p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#0b1e2d] dark:text-white mb-4">
            Strong Performers vs Whole Selection
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 pr-3 font-medium">Metric</th>
                  <th className="py-2.5 px-3 font-medium text-right">Strong Performers (4–5)</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Whole Selection</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 dark:divide-white/10 tabular-nums">
                <tr>
                  <td className="py-3 pr-3 text-slate-700 dark:text-slate-200">Headcount</td>
                  <td className="py-3 px-3 text-right font-semibold text-[#0b1e2d] dark:text-white">
                    {strong.count.toLocaleString()}
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-600 dark:text-slate-300">
                    {selectionKpis.headcount.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-3 text-slate-700 dark:text-slate-200">Exits</td>
                  <td className="py-3 px-3 text-right font-semibold text-[#0b1e2d] dark:text-white">
                    {strong.exits.toLocaleString()}
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-600 dark:text-slate-300">
                    {selectionKpis.exits.toLocaleString()}
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-3 text-slate-700 dark:text-slate-200">Attrition Rate</td>
                  <td className="py-3 px-3 text-right font-semibold text-[#0b1e2d] dark:text-white">
                    {strong.attritionRate.toFixed(1)}%
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-600 dark:text-slate-300">
                    {selectionKpis.attritionRate.toFixed(1)}%
                  </td>
                </tr>
                <tr>
                  <td className="py-3 pr-3 text-slate-700 dark:text-slate-200">Voluntary Share</td>
                  <td className="py-3 px-3 text-right font-semibold text-[#0b1e2d] dark:text-white">
                    {strong.voluntaryShare.toFixed(1)}%
                  </td>
                  <td className="py-3 pl-3 text-right text-slate-600 dark:text-slate-300">
                    {selectionKpis.voluntaryShare.toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>

        {/* Top 3 Exit Reasons */}
        <article className="ocean-glass ocean-card-glow p-5 sm:p-6">
          <h2 className="font-display text-lg font-bold text-[#0b1e2d] dark:text-white mb-1">
            Top 3 Exit Reasons Among Strong Performers
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Share of exits among leavers rated 4 or 5 on performance
          </p>

          {strong.topReasons.length === 0 ? (
            <p className="text-sm text-slate-600 dark:text-slate-300 py-8 text-center">
              No strong-performer exits recorded in this selection.
            </p>
          ) : (
            <div className="space-y-4">
              {strong.topReasons.map((r, idx) => {
                const widthPct = Math.max(8, (r.count / maxReasonCount) * 100);
                return (
                  <div key={r.reason}>
                    <div className="flex items-center justify-between text-sm mb-1.5">
                      <span className="font-semibold text-[#0b1e2d] dark:text-white">
                        {idx + 1}. {r.reason}
                      </span>
                      <span className="font-mono-tabular text-xs text-slate-600 dark:text-slate-300">
                        {r.count} exits ({r.share.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${
                          barGradients[idx % barGradients.length]
                        } transition-all duration-500 ease-out`}
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      </div>

      {/* Strong Performers Breakdown by Department & Job Level */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <article className="ocean-glass p-5">
          <h2 className="font-display text-base font-bold text-[#0b1e2d] dark:text-white mb-3">
            Strong Performer Attrition by Department
          </h2>
          {strongByDept.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No data available.</p>
          ) : (
            <div className="space-y-2 text-xs sm:text-sm tabular-nums">
              {strongByDept.map((d) => (
                <div
                  key={d.key}
                  className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-white/10 last:border-0"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">{d.label}</span>
                  <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                    {d.rate.toFixed(1)}% ({d.exits} of {d.count})
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="ocean-glass p-5">
          <h2 className="font-display text-base font-bold text-[#0b1e2d] dark:text-white mb-3">
            Strong Performer Attrition by Job Level
          </h2>
          {strongByLevel.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">No data available.</p>
          ) : (
            <div className="space-y-2 text-xs sm:text-sm tabular-nums">
              {strongByLevel.map((l) => (
                <div
                  key={l.key}
                  className="flex items-center justify-between py-1.5 border-b border-slate-200/60 dark:border-white/10 last:border-0"
                >
                  <span className="font-medium text-slate-800 dark:text-slate-200">{l.label}</span>
                  <span className="font-mono-tabular text-slate-600 dark:text-slate-300">
                    {l.rate.toFixed(1)}% ({l.exits} of {l.count})
                  </span>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>
    </PageShell>
  );
}
