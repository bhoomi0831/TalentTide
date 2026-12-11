import { Clock, LogOut, TrendingUp, UserMinus, Users } from 'lucide-react';
import { KpiMetrics } from '../types/hr';
import { CountUpNumber } from './CountUpNumber';

interface KpiRowProps {
  selectionKpis: KpiMetrics;
  companyKpis: KpiMetrics;
  isFiltered: boolean;
}

export function KpiRow({ selectionKpis, companyKpis, isFiltered }: KpiRowProps) {
  const rateDiff = selectionKpis.attritionRate - companyKpis.attritionRate;
  const volDiff = selectionKpis.voluntaryShare - companyKpis.voluntaryShare;
  const tenureDiff = selectionKpis.avgLeaverTenure - companyKpis.avgLeaverTenure;

  const headcountShare =
    companyKpis.headcount > 0
      ? (selectionKpis.headcount / companyKpis.headcount) * 100
      : 0;
  const exitsShare =
    companyKpis.exits > 0 ? (selectionKpis.exits / companyKpis.exits) * 100 : 0;

  const diffTone = (diff: number, higherIsWorse: boolean) => {
    if (Math.abs(diff) < 0.05) {
      return 'text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-white/10 border-slate-200 dark:border-white/15';
    }
    const isWorse = higherIsWorse ? diff > 0 : diff < 0;
    return isWorse
      ? 'text-[#b91c1c] dark:text-[#ff6b6b] bg-[#ff6b6b]/15 border-[#ff6b6b]/40'
      : 'text-[#047857] dark:text-[#2ee6a8] bg-[#2ee6a8]/15 border-[#2ee6a8]/40';
  };

  const formatSigned = (diff: number, decimals = 1, unit = 'pts') => {
    const arrow = diff > 0.005 ? '▲ ' : diff < -0.005 ? '▼ ' : '';
    const sign = diff > 0.005 ? '+' : '';
    return `${arrow}${sign}${diff.toFixed(decimals)} ${unit}`;
  };

  return (
    <section aria-label="Key attrition metrics" className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
      {/* 1. Headcount - Sky */}
      <div className="ocean-glass p-4 sm:p-5 hover:border-[#4cc9f0]/60 hover:shadow-[0_0_24px_-8px_rgba(76,201,240,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Headcount
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#4cc9f0]/20 text-[#0284c7] dark:text-[#4cc9f0] shrink-0">
            <Users className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
          <CountUpNumber value={selectionKpis.headcount} decimals={0} />
        </div>
        {isFiltered && (
          <div className="mt-2.5 inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium tabular-nums text-[#0369a1] dark:text-[#4cc9f0] bg-[#4cc9f0]/15 border-[#4cc9f0]/35">
            {headcountShare.toFixed(1)}% of company ({companyKpis.headcount.toLocaleString()})
          </div>
        )}
      </div>

      {/* 2. Exits - Coral */}
      <div className="ocean-glass p-4 sm:p-5 hover:border-[#ff6b6b]/60 hover:shadow-[0_0_24px_-8px_rgba(255,107,107,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Exits
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#ff6b6b]/20 text-[#dc2626] dark:text-[#ff6b6b] shrink-0">
            <UserMinus className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
          <CountUpNumber value={selectionKpis.exits} decimals={0} />
        </div>
        {isFiltered && (
          <div className="mt-2.5 inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium tabular-nums text-[#b91c1c] dark:text-[#ff6b6b] bg-[#ff6b6b]/15 border-[#ff6b6b]/35">
            {exitsShare.toFixed(1)}% of company ({companyKpis.exits.toLocaleString()})
          </div>
        )}
      </div>

      {/* 3. Attrition % - Sunflower */}
      <div className="ocean-glass p-4 sm:p-5 hover:border-[#ffc94d]/60 hover:shadow-[0_0_24px_-8px_rgba(255,201,77,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Attrition Rate
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#ffc94d]/25 text-[#b45309] dark:text-[#ffc94d] shrink-0">
            <TrendingUp className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
          <CountUpNumber value={selectionKpis.attritionRate} decimals={1} suffix="%" />
        </div>
        {isFiltered && (
          <div
            className={`mt-2.5 inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium tabular-nums ${diffTone(
              rateDiff,
              true
            )}`}
          >
            {formatSigned(rateDiff, 1, 'pts')} vs company {companyKpis.attritionRate.toFixed(1)}%
          </div>
        )}
      </div>

      {/* 4. Avg Tenure of Leavers - Mint */}
      <div className="ocean-glass p-4 sm:p-5 hover:border-[#2ee6a8]/60 hover:shadow-[0_0_24px_-8px_rgba(46,230,168,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Avg Leaver Tenure
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2ee6a8]/20 text-[#047857] dark:text-[#2ee6a8] shrink-0">
            <Clock className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
          <CountUpNumber value={selectionKpis.avgLeaverTenure} decimals={2} suffix=" yrs" />
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-300 tabular-nums">
          Stayers avg: {selectionKpis.avgStayerTenure.toFixed(2)} yrs
        </p>
        {isFiltered && selectionKpis.exits > 0 && (
          <div
            className={`mt-2 inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium tabular-nums ${diffTone(
              tenureDiff,
              false
            )}`}
          >
            {formatSigned(tenureDiff, 2, 'yrs')} vs company {companyKpis.avgLeaverTenure.toFixed(2)} yrs
          </div>
        )}
      </div>

      {/* 5. Voluntary % - Sky/Mint */}
      <div className="col-span-2 lg:col-span-1 ocean-glass p-4 sm:p-5 hover:border-[#4cc9f0]/60 hover:shadow-[0_0_24px_-8px_rgba(76,201,240,0.45)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300">
            Voluntary Exits
          </span>
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-gradient-to-br from-[#ff6b6b]/20 to-[#ffc94d]/25 text-[#c2410c] dark:text-[#ffc94d] shrink-0">
            <LogOut className="w-4 h-4" />
          </span>
        </div>
        <div className="mt-2 font-display text-2xl sm:text-3xl font-bold text-[#0b1e2d] dark:text-white tabular-nums">
          <CountUpNumber value={selectionKpis.voluntaryShare} decimals={1} suffix="%" />
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-300 tabular-nums">
          {selectionKpis.voluntaryExits.toLocaleString()} of {selectionKpis.exits.toLocaleString()} exits
        </p>
        {isFiltered && selectionKpis.exits > 0 && (
          <div
            className={`mt-2 inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium tabular-nums ${diffTone(
              volDiff,
              true
            )}`}
          >
            {formatSigned(volDiff, 1, 'pts')} vs company {companyKpis.voluntaryShare.toFixed(1)}%
          </div>
        )}
      </div>
    </section>
  );
}
