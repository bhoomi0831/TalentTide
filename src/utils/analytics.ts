import {
  ActionRecommendation,
  DriverKey,
  EmployeeRecord,
  FilterState,
  GroupStat,
  KpiMetrics,
  MonthlyExitPoint,
  ReasonDrilldown,
  ReasonStat,
  StoryData,
  StrongPerformerStats,
} from '../types/hr';

const FISCAL_MONTHS: { key: string; label: string }[] = [
  { key: '2025-04', label: 'Apr 2025' },
  { key: '2025-05', label: 'May 2025' },
  { key: '2025-06', label: 'Jun 2025' },
  { key: '2025-07', label: 'Jul 2025' },
  { key: '2025-08', label: 'Aug 2025' },
  { key: '2025-09', label: 'Sep 2025' },
  { key: '2025-10', label: 'Oct 2025' },
  { key: '2025-11', label: 'Nov 2025' },
  { key: '2025-12', label: 'Dec 2025' },
  { key: '2026-01', label: 'Jan 2026' },
  { key: '2026-02', label: 'Feb 2026' },
  { key: '2026-03', label: 'Mar 2026' },
];

export function sortJobLevels(levels: string[]): string[] {
  const rank = (lvl: string): number => {
    const match = lvl.trim().match(/^L(\d+)/i);
    if (match) return Number(match[1]);
    const lower = lvl.toLowerCase();
    if (lower.includes('entry')) return 1;
    if (lower.includes('mid') || lower.includes('associate')) return 2;
    if (lower.includes('senior manager')) return 4;
    if (lower.includes('manager') || lower.includes('lead')) return 3;
    return 99;
  };
  return [...levels].sort((a, b) => {
    const diff = rank(a) - rank(b);
    return diff !== 0 ? diff : a.localeCompare(b);
  });
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const deptSet = new Set<string>();
  const levelSet = new Set<string>();
  const locSet = new Set<string>();

  for (const r of records) {
    if (r.Department) deptSet.add(r.Department);
    if (r.Job_Level) levelSet.add(r.Job_Level);
    if (r.Location) locSet.add(r.Location);
  }

  return {
    departments: [...deptSet].sort((a, b) => a.localeCompare(b)),
    jobLevels: sortJobLevels([...levelSet]),
    locations: [...locSet].sort((a, b) => a.localeCompare(b)),
    overtimes: ['Yes', 'No'],
  };
}

export function applyFilters(records: EmployeeRecord[], filters: FilterState): EmployeeRecord[] {
  return records.filter((r) => {
    if (filters.department !== 'All' && r.Department !== filters.department) return false;
    if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
    if (filters.location !== 'All' && r.Location !== filters.location) return false;
    if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) return false;
    return true;
  });
}

export function hasActiveFilters(filters: FilterState): boolean {
  return (
    filters.department !== 'All' ||
    filters.jobLevel !== 'All' ||
    filters.location !== 'All' ||
    filters.overtime !== 'All'
  );
}

export function describeFilters(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.overtime !== 'All') parts.push(`Overtime: ${filters.overtime}`);
  return parts.length > 0 ? parts.join(' | ') : 'All employees (no active filters)';
}

export function computeKpis(records: EmployeeRecord[]): KpiMetrics {
  const headcount = records.length;
  let exits = 0;
  let voluntaryExits = 0;
  let leaverTenureSum = 0;
  let stayerTenureSum = 0;
  let stayerCount = 0;

  for (const r of records) {
    if (r.isAttrition) {
      exits++;
      leaverTenureSum += r.Tenure_Years;
      if (r.isVoluntary) voluntaryExits++;
    } else {
      stayerCount++;
      stayerTenureSum += r.Tenure_Years;
    }
  }

  return {
    headcount,
    exits,
    attritionRate: headcount > 0 ? (exits / headcount) * 100 : 0,
    avgLeaverTenure: exits > 0 ? leaverTenureSum / exits : 0,
    avgStayerTenure: stayerCount > 0 ? stayerTenureSum / stayerCount : 0,
    voluntaryExits,
    voluntaryShare: exits > 0 ? (voluntaryExits / exits) * 100 : 0,
  };
}

export function computeGroupStats(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string,
  orderedKeys?: string[],
  labelMap?: Record<string, string>
): GroupStat[] {
  const buckets = new Map<string, { count: number; exits: number; voluntaryExits: number }>();

  if (orderedKeys) {
    for (const k of orderedKeys) {
      buckets.set(k, { count: 0, exits: 0, voluntaryExits: 0 });
    }
  }

  for (const r of records) {
    const k = keyFn(r);
    let b = buckets.get(k);
    if (!b) {
      b = { count: 0, exits: 0, voluntaryExits: 0 };
      buckets.set(k, b);
    }
    b.count++;
    if (r.isAttrition) {
      b.exits++;
      if (r.isVoluntary) b.voluntaryExits++;
    }
  }

  const result: GroupStat[] = [];
  for (const [key, b] of buckets.entries()) {
    if (b.count === 0 && !orderedKeys) continue;
    result.push({
      key,
      label: labelMap?.[key] ?? key,
      count: b.count,
      exits: b.exits,
      rate: b.count > 0 ? (b.exits / b.count) * 100 : 0,
      voluntaryExits: b.voluntaryExits,
    });
  }

  return result;
}

export function getPayBand(ctc: number): string {
  if (ctc <= 5) return 'Up to ₹5L';
  if (ctc <= 10) return '₹5–10L';
  if (ctc <= 15) return '₹10–15L';
  return 'Over ₹15L';
}

export function getTenureBand(years: number): string {
  if (years <= 1) return 'Up to 1 yr';
  if (years <= 3) return '1–3 yrs';
  if (years <= 5) return '3–5 yrs';
  return 'Over 5 yrs';
}

export function getPromoBand(years: number): string {
  if (years < 1) return '0 yrs';
  if (years <= 2) return '1–2 yrs';
  if (years <= 4) return '3–4 yrs';
  return '5+ yrs';
}

export function getCommuteBand(mins: number): string {
  if (mins <= 15) return '0–15 min';
  if (mins <= 30) return '16–30 min';
  if (mins <= 45) return '31–45 min';
  return '46+ min';
}

export function computeDeptOrLocationStats(
  records: EmployeeRecord[],
  mode: 'department' | 'location'
): { stats: GroupStat[]; title: string } {
  const stats = computeGroupStats(records, (r) =>
    mode === 'department' ? r.Department : r.Location
  ).sort((a, b) => {
    if (Math.abs(b.rate - a.rate) > 0.0001) return b.rate - a.rate;
    if (b.exits !== a.exits) return b.exits - a.exits;
    return a.label.localeCompare(b.label);
  });

  const noun = mode === 'department' ? 'department' : 'location';
  if (stats.length === 0) {
    return { stats, title: `No ${noun} data in this selection` };
  }

  const top = stats[0];
  if (top.exits === 0) {
    return { stats, title: `No exits recorded across ${stats.length} ${noun}s` };
  }

  const topRounded = top.rate.toFixed(1);
  const tied = stats.filter((s) => s.rate.toFixed(1) === topRounded);
  if (tied.length > 1) {
    const names = tied.slice(0, 2).map((t) => t.label).join(' and ');
    return {
      stats,
      title: `${names}${tied.length > 2 ? ` (+${tied.length - 2})` : ''} tie for highest attrition at ${topRounded}%`,
    };
  }

  return {
    stats,
    title: `${top.label} has the highest attrition at ${topRounded}%`,
  };
}

export function computeJobLevelStats(records: EmployeeRecord[]): {
  stats: GroupStat[];
  title: string;
} {
  const rawLevels = [...new Set(records.map((r) => r.Job_Level))];
  const ordered = sortJobLevels(rawLevels);
  const stats = computeGroupStats(records, (r) => r.Job_Level, ordered);

  if (stats.length === 0) {
    return { stats, title: 'No job level data in this selection' };
  }

  const sortedByRate = [...stats].sort((a, b) => b.rate - a.rate);
  const top = sortedByRate[0];
  if (top.exits === 0) {
    return { stats, title: 'No exits recorded across job levels' };
  }

  const topRounded = top.rate.toFixed(1);
  const tied = sortedByRate.filter((s) => s.rate.toFixed(1) === topRounded);
  if (tied.length > 1) {
    return {
      stats,
      title: `${tied[0].label} and ${tied[1].label} tie for highest attrition at ${topRounded}%`,
    };
  }

  return {
    stats,
    title: `${top.label} has the highest attrition at ${topRounded}%`,
  };
}

export function computeExitReasons(records: EmployeeRecord[]): {
  reasons: ReasonStat[];
  totalExits: number;
  title: string;
} {
  const leavers = records.filter((r) => r.isAttrition);
  const totalExits = leavers.length;

  if (totalExits === 0) {
    return {
      reasons: [],
      totalExits: 0,
      title: 'No exits in this selection to break down by reason',
    };
  }

  const counts = new Map<string, number>();
  for (const r of leavers) {
    const reason = r.Exit_Reason || 'Unspecified';
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }

  const reasons: ReasonStat[] = [...counts.entries()]
    .map(([reason, count]) => ({
      reason,
      count,
      share: (count / totalExits) * 100,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.reason.localeCompare(b.reason);
    });

  const topCount = reasons[0].count;
  const tiedTop = reasons.filter((r) => r.count === topCount);
  const topShare = reasons[0].share.toFixed(1);

  let title = '';
  if (tiedTop.length > 1) {
    const names = tiedTop.map((t) => t.reason).join(' and ');
    title = `${names} tie as the top exit reasons (${topShare}% each)`;
  } else {
    title = `${reasons[0].reason} is the top exit reason (${topShare}% of exits)`;
  }

  return { reasons, totalExits, title };
}

export function computeReasonDrilldown(
  records: EmployeeRecord[],
  reason: string
): ReasonDrilldown | null {
  const leavers = records.filter((r) => r.isAttrition);
  const totalExits = leavers.length;
  if (totalExits === 0) return null;

  const matching = leavers.filter((r) => (r.Exit_Reason || 'Unspecified') === reason);
  if (matching.length === 0) return null;

  const deptCounts = new Map<string, number>();
  const levelCounts = new Map<string, number>();
  let strongPerformerCount = 0;

  for (const r of matching) {
    deptCounts.set(r.Department, (deptCounts.get(r.Department) ?? 0) + 1);
    levelCounts.set(r.Job_Level, (levelCounts.get(r.Job_Level) ?? 0) + 1);
    if (r.Performance_Rating >= 4) strongPerformerCount++;
  }

  const topDepartments = [...deptCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 3);

  const topJobLevels = [...levelCounts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 3);

  return {
    reason,
    count: matching.length,
    share: (matching.length / totalExits) * 100,
    topDepartments,
    topJobLevels,
    strongPerformerCount,
    strongPerformerShare: (strongPerformerCount / matching.length) * 100,
  };
}

export interface ManagerOvertimeData {
  ratings: string[];
  onOvertime: GroupStat[];
  noOvertime: GroupStat[];
  title: string;
}

export function computeManagerOvertimeStats(records: EmployeeRecord[]): ManagerOvertimeData {
  const ratings = ['1', '2', '3', '4', '5'];
  const otRecords = records.filter((r) => r.isOvertime);
  const noOtRecords = records.filter((r) => !r.isOvertime);

  const onOvertime = computeGroupStats(
    otRecords,
    (r) => String(Math.round(r.Manager_Rating)),
    ratings
  );
  const noOvertime = computeGroupStats(
    noOtRecords,
    (r) => String(Math.round(r.Manager_Rating)),
    ratings
  );

  // Pick takeaway
  let bestIdx = -1;
  let bestRate = -1;
  for (let i = 0; i < ratings.length; i++) {
    const ot = onOvertime[i];
    if (ot.count > 0 && ot.rate > bestRate) {
      bestRate = ot.rate;
      bestIdx = i;
    }
  }

  let title = 'Attrition by manager rating and overtime status';
  if (bestIdx >= 0 && bestRate > 0) {
    const ot = onOvertime[bestIdx];
    const noOt = noOvertime[bestIdx];
    if (noOt.count > 0) {
      title = `Manager Rating ${ratings[bestIdx]} with overtime hits ${ot.rate.toFixed(1)}% vs ${noOt.rate.toFixed(1)}% without`;
    } else {
      title = `Manager Rating ${ratings[bestIdx]} on overtime shows ${ot.rate.toFixed(1)}% attrition`;
    }
  } else if (records.every((r) => !r.isAttrition)) {
    title = 'No exits across manager ratings in this selection';
  }

  return { ratings, onOvertime, noOvertime, title };
}

export interface DriverOption {
  key: DriverKey;
  label: string;
  referenceOnly?: boolean;
}

export const DRIVER_OPTIONS: DriverOption[] = [
  { key: 'overtime', label: 'Overtime' },
  { key: 'payBand', label: 'Pay band' },
  { key: 'managerRating', label: 'Manager rating' },
  { key: 'jobSatisfaction', label: 'Job satisfaction' },
  { key: 'workLifeBalance', label: 'Work-life balance' },
  { key: 'tenure', label: 'Tenure' },
  { key: 'yearsSincePromotion', label: 'Years since promotion', referenceOnly: true },
  { key: 'performanceRating', label: 'Performance rating' },
  { key: 'workMode', label: 'Work mode' },
  { key: 'commute', label: 'Commute' },
];

export function computeDriverStats(
  records: EmployeeRecord[],
  driver: DriverKey
): { stats: GroupStat[]; title: string; referenceOnly: boolean } {
  let stats: GroupStat[] = [];
  let referenceOnly = false;

  switch (driver) {
    case 'overtime': {
      stats = computeGroupStats(
        records,
        (r) => (r.isOvertime ? 'Yes' : 'No'),
        ['Yes', 'No'],
        { Yes: 'On overtime', No: 'No overtime' }
      );
      break;
    }
    case 'payBand': {
      const order = ['Up to ₹5L', '₹5–10L', '₹10–15L', 'Over ₹15L'];
      stats = computeGroupStats(records, (r) => getPayBand(r.Annual_CTC_Lakh), order);
      break;
    }
    case 'managerRating': {
      const order = ['1', '2', '3', '4', '5'];
      stats = computeGroupStats(
        records,
        (r) => String(Math.round(r.Manager_Rating)),
        order,
        { '1': 'Rating 1', '2': 'Rating 2', '3': 'Rating 3', '4': 'Rating 4', '5': 'Rating 5' }
      );
      break;
    }
    case 'jobSatisfaction': {
      const order = ['1', '2', '3', '4', '5'];
      stats = computeGroupStats(
        records,
        (r) => String(Math.round(r.Job_Satisfaction)),
        order,
        { '1': '1 (Low)', '2': '2', '3': '3', '4': '4', '5': '5 (High)' }
      );
      break;
    }
    case 'workLifeBalance': {
      const order = ['1', '2', '3', '4', '5'];
      stats = computeGroupStats(
        records,
        (r) => String(Math.round(r.Work_Life_Balance)),
        order,
        { '1': '1 (Low)', '2': '2', '3': '3', '4': '4', '5': '5 (High)' }
      );
      break;
    }
    case 'tenure': {
      const order = ['Up to 1 yr', '1–3 yrs', '3–5 yrs', 'Over 5 yrs'];
      stats = computeGroupStats(records, (r) => getTenureBand(r.Tenure_Years), order);
      break;
    }
    case 'yearsSincePromotion': {
      referenceOnly = true;
      const order = ['0 yrs', '1–2 yrs', '3–4 yrs', '5+ yrs'];
      stats = computeGroupStats(records, (r) => getPromoBand(r.Years_Since_Promotion), order);
      break;
    }
    case 'performanceRating': {
      const order = ['1', '2', '3', '4', '5'];
      stats = computeGroupStats(
        records,
        (r) => String(Math.round(r.Performance_Rating)),
        order,
        { '1': 'Rating 1', '2': 'Rating 2', '3': 'Rating 3', '4': 'Rating 4', '5': 'Rating 5' }
      );
      break;
    }
    case 'workMode': {
      const canonical = ['Onsite', 'Hybrid', 'Remote'];
      const present = new Set(records.map((r) => r.Work_Mode));
      const order = [
        ...canonical.filter((m) => present.has(m)),
        ...[...present].filter((m) => !canonical.includes(m)).sort(),
      ];
      stats = computeGroupStats(records, (r) => r.Work_Mode, order);
      break;
    }
    case 'commute': {
      const order = ['0–15 min', '16–30 min', '31–45 min', '46+ min'];
      stats = computeGroupStats(records, (r) => getCommuteBand(r.Commute_Minutes), order);
      break;
    }
  }

  const nonEmpty = stats.filter((s) => s.count > 0);
  if (nonEmpty.length === 0) {
    return { stats, title: 'No data available for this driver', referenceOnly };
  }

  const sorted = [...nonEmpty].sort((a, b) => b.rate - a.rate);
  const top = sorted[0];
  const low = sorted[sorted.length - 1];

  if (top.exits === 0) {
    return { stats, title: 'No exits recorded across these groups', referenceOnly };
  }

  const driverLabel = DRIVER_OPTIONS.find((d) => d.key === driver)?.label ?? 'Factor';
  let title = `${top.label} has the highest attrition at ${top.rate.toFixed(1)}%`;
  if (sorted.length > 1 && top.key !== low.key) {
    title = `${driverLabel}: ${top.label} reaches ${top.rate.toFixed(1)}% vs ${low.rate.toFixed(1)}% for ${low.label}`;
  }
  if (referenceOnly) {
    title += ' (for reference only)';
  }

  return { stats, title, referenceOnly };
}

export function computeMonthlyExits(records: EmployeeRecord[]): {
  points: MonthlyExitPoint[];
  title: string;
} {
  const monthMap = new Map<string, { label: string; voluntary: number; involuntary: number }>();

  for (const m of FISCAL_MONTHS) {
    monthMap.set(m.key, { label: m.label, voluntary: 0, involuntary: 0 });
  }

  for (const r of records) {
    if (!r.isAttrition || !r.exitMonthKey) continue;
    let entry = monthMap.get(r.exitMonthKey);
    if (!entry) {
      // Handle unexpected dates outside Apr 2025 - Mar 2026 gracefully
      const [yrStr, moStr] = r.exitMonthKey.split('-');
      const dt = new Date(Number(yrStr), Number(moStr) - 1, 1);
      const label = Number.isNaN(dt.getTime())
        ? r.exitMonthKey
        : dt.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      entry = { label, voluntary: 0, involuntary: 0 };
      monthMap.set(r.exitMonthKey, entry);
    }
    if (r.isVoluntary) entry.voluntary++;
    else entry.involuntary++;
  }

  const points: MonthlyExitPoint[] = [...monthMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([monthKey, val]) => ({
      monthKey,
      label: val.label,
      voluntary: val.voluntary,
      involuntary: val.involuntary,
      total: val.voluntary + val.involuntary,
    }));

  const maxTotal = Math.max(...points.map((p) => p.total), 0);
  if (maxTotal === 0) {
    return { points, title: 'No dated exits recorded in 1 Apr 2025 – 31 Mar 2026' };
  }

  const peaks = points.filter((p) => p.total === maxTotal);
  if (peaks.length > 1) {
    const names = peaks.slice(0, 2).map((p) => p.label).join(' and ');
    return {
      points,
      title: `Exits peaked in ${names}${peaks.length > 2 ? ` (+${peaks.length - 2})` : ''} with ${maxTotal} departures each`,
    };
  }

  const peak = peaks[0];
  return {
    points,
    title: `Exits peaked in ${peak.label} with ${peak.total} departures (${peak.voluntary} voluntary, ${peak.involuntary} involuntary)`,
  };
}

export function computeStrongPerformers(records: EmployeeRecord[]): StrongPerformerStats {
  const strong = records.filter((r) => r.Performance_Rating >= 4);
  const kpis = computeKpis(strong);
  const { reasons } = computeExitReasons(strong);

  return {
    count: kpis.headcount,
    exits: kpis.exits,
    attritionRate: kpis.attritionRate,
    voluntaryExits: kpis.voluntaryExits,
    voluntaryShare: kpis.voluntaryShare,
    topReasons: reasons.slice(0, 3),
  };
}

interface FactorGap {
  id: string;
  gap: number;
  sentence: string;
  highLabel: string;
  lowLabel: string;
  highRate: number;
  lowRate: number;
  highCount: number;
  isOverlapNoteNeeded?: boolean;
}

function findHighLowGap(
  stats: GroupStat[],
  minGroupSize = 15
): { high: GroupStat; low: GroupStat; gap: number } | null {
  const eligible = stats.filter((s) => s.count >= minGroupSize);
  if (eligible.length < 2) return null;
  const sorted = [...eligible].sort((a, b) => b.rate - a.rate);
  const high = sorted[0];
  const low = sorted[sorted.length - 1];
  const gap = high.rate - low.rate;
  if (gap <= 5) return null;
  return { high, low, gap };
}

function findBinaryGap(
  a: GroupStat,
  b: GroupStat,
  minGroupSize = 15
): { high: GroupStat; low: GroupStat; gap: number } | null {
  if (a.count < minGroupSize || b.count < minGroupSize) return null;
  const high = a.rate >= b.rate ? a : b;
  const low = a.rate >= b.rate ? b : a;
  const gap = high.rate - low.rate;
  if (gap <= 5) return null;
  return { high, low, gap };
}

export function generateStory(records: EmployeeRecord[]): StoryData {
  const kpis = computeKpis(records);
  const strong = computeStrongPerformers(records);
  const deptResult = computeDeptOrLocationStats(records, 'department');
  const levelResult = computeJobLevelStats(records);
  const locResult = computeDeptOrLocationStats(records, 'location');

  // Headline
  let headline = '';
  if (kpis.headcount === 0) {
    headline = 'No employees match the current filter selection.';
  } else {
    const topDept = deptResult.stats[0];
    if (deptResult.stats.length > 1 && topDept && topDept.exits > 0) {
      headline = `${kpis.attritionRate.toFixed(1)}% of employees in this selection left (${kpis.exits.toLocaleString()} of ${kpis.headcount.toLocaleString()}), and ${topDept.label} has the highest rate at ${topDept.rate.toFixed(1)}%.`;
    } else if (levelResult.stats.length > 1) {
      const topLvl = [...levelResult.stats].sort((a, b) => b.rate - a.rate)[0];
      headline = `${kpis.attritionRate.toFixed(1)}% of employees in this selection left (${kpis.exits.toLocaleString()} of ${kpis.headcount.toLocaleString()}), with ${topLvl.label} highest at ${topLvl.rate.toFixed(1)}%.`;
    } else {
      headline = `${kpis.attritionRate.toFixed(1)}% of employees in this selection left (${kpis.exits.toLocaleString()} of ${kpis.headcount.toLocaleString()}).`;
    }
  }

  // Context
  const isSmallGroup = kpis.headcount > 0 && kpis.headcount < 30;
  let context = '';
  if (kpis.headcount === 0) {
    context = 'Adjust or reset your filters to examine attrition metrics across the workforce.';
  } else {
    context = `This selection covers ${kpis.headcount.toLocaleString()} employees across 1 Apr 2025 – 31 Mar 2026, with ${kpis.exits.toLocaleString()} total exits (${kpis.attritionRate.toFixed(1)}% attrition). Of those departures, ${kpis.voluntaryExits.toLocaleString()} (${kpis.voluntaryShare.toFixed(1)}%) were voluntary, and leavers averaged ${kpis.avgLeaverTenure.toFixed(2)} years of tenure compared with ${kpis.avgStayerTenure.toFixed(2)} years for stayers.`;
    if (isSmallGroup) {
      context += ' Small group (fewer than 30 employees) — treat these numbers with care.';
    }
  }

  // Evaluate the 9 allowed insight factors (gap > 5 pts AND each group >= 15 employees)
  // NEVER include Years_Since_Promotion, Gender, or Age.
  // ALWAYS use "is associated with", NEVER "causes" or "drives".
  const gaps: FactorGap[] = [];

  // 1. Department
  const deptGap = findHighLowGap(deptResult.stats);
  if (deptGap) {
    gaps.push({
      id: 'department',
      gap: deptGap.gap,
      highLabel: deptGap.high.label,
      lowLabel: deptGap.low.label,
      highRate: deptGap.high.rate,
      lowRate: deptGap.low.rate,
      highCount: deptGap.high.count,
      sentence: `Department is associated with a ${deptGap.gap.toFixed(1)}-point spread: ${deptGap.high.label} records ${deptGap.high.rate.toFixed(1)}% attrition (${deptGap.high.exits} of ${deptGap.high.count}) compared with ${deptGap.low.rate.toFixed(1)}% in ${deptGap.low.label} (${deptGap.low.exits} of ${deptGap.low.count}).`,
    });
  }

  // 2. Job Level
  const levelGap = findHighLowGap(levelResult.stats);
  if (levelGap) {
    gaps.push({
      id: 'jobLevel',
      gap: levelGap.gap,
      highLabel: levelGap.high.label,
      lowLabel: levelGap.low.label,
      highRate: levelGap.high.rate,
      lowRate: levelGap.low.rate,
      highCount: levelGap.high.count,
      isOverlapNoteNeeded: true,
      sentence: `Job level is associated with a ${levelGap.gap.toFixed(1)}-point difference: ${levelGap.high.label} sits at ${levelGap.high.rate.toFixed(1)}% (${levelGap.high.exits} of ${levelGap.high.count}) versus ${levelGap.low.rate.toFixed(1)}% at ${levelGap.low.label} (${levelGap.low.exits} of ${levelGap.low.count}).`,
    });
  }

  // 3. Location
  const locGap = findHighLowGap(locResult.stats);
  if (locGap) {
    gaps.push({
      id: 'location',
      gap: locGap.gap,
      highLabel: locGap.high.label,
      lowLabel: locGap.low.label,
      highRate: locGap.high.rate,
      lowRate: locGap.low.rate,
      highCount: locGap.high.count,
      sentence: `Location is associated with a ${locGap.gap.toFixed(1)}-point gap, led by ${locGap.high.label} at ${locGap.high.rate.toFixed(1)}% (${locGap.high.exits} of ${locGap.high.count}) versus ${locGap.low.label} at ${locGap.low.rate.toFixed(1)}% (${locGap.low.exits} of ${locGap.low.count}).`,
    });
  }

  // 4. Overtime Yes vs No
  const otStats = computeGroupStats(
    records,
    (r) => (r.isOvertime ? 'Yes' : 'No'),
    ['Yes', 'No'],
    { Yes: 'On overtime', No: 'No overtime' }
  );
  const otGap = findBinaryGap(otStats[0], otStats[1]);
  if (otGap) {
    gaps.push({
      id: 'overtime',
      gap: otGap.gap,
      highLabel: otGap.high.label,
      lowLabel: otGap.low.label,
      highRate: otGap.high.rate,
      lowRate: otGap.low.rate,
      highCount: otGap.high.count,
      sentence: `Working overtime is associated with higher attrition: ${otGap.high.rate.toFixed(1)}% for ${otGap.high.label.toLowerCase()} (${otGap.high.exits} of ${otGap.high.count}) versus ${otGap.low.rate.toFixed(1)}% for ${otGap.low.label.toLowerCase()} (${otGap.low.exits} of ${otGap.low.count}), a ${otGap.gap.toFixed(1)}-point gap.`,
    });
  }

  // 5. Manager Rating 1-2 vs 4-5
  const mgrLow = records.filter((r) => r.Manager_Rating >= 1 && r.Manager_Rating <= 2);
  const mgrHigh = records.filter((r) => r.Manager_Rating >= 4 && r.Manager_Rating <= 5);
  const mgrLowKpi = computeKpis(mgrLow);
  const mgrHighKpi = computeKpis(mgrHigh);
  const mgrGap = findBinaryGap(
    {
      key: '1-2',
      label: 'Manager rating 1–2',
      count: mgrLowKpi.headcount,
      exits: mgrLowKpi.exits,
      rate: mgrLowKpi.attritionRate,
      voluntaryExits: mgrLowKpi.voluntaryExits,
    },
    {
      key: '4-5',
      label: 'Manager rating 4–5',
      count: mgrHighKpi.headcount,
      exits: mgrHighKpi.exits,
      rate: mgrHighKpi.attritionRate,
      voluntaryExits: mgrHighKpi.voluntaryExits,
    }
  );
  if (mgrGap) {
    gaps.push({
      id: 'managerRating',
      gap: mgrGap.gap,
      highLabel: mgrGap.high.label,
      lowLabel: mgrGap.low.label,
      highRate: mgrGap.high.rate,
      lowRate: mgrGap.low.rate,
      highCount: mgrGap.high.count,
      sentence: `Lower manager ratings are associated with elevated exits: ${mgrGap.high.label} shows ${mgrGap.high.rate.toFixed(1)}% attrition (${mgrGap.high.exits} of ${mgrGap.high.count}) compared with ${mgrGap.low.rate.toFixed(1)}% for ${mgrGap.low.label} (${mgrGap.low.exits} of ${mgrGap.low.count}).`,
    });
  }

  // 6. Pay band
  const payStats = computeGroupStats(
    records,
    (r) => getPayBand(r.Annual_CTC_Lakh),
    ['Up to ₹5L', '₹5–10L', '₹10–15L', 'Over ₹15L']
  );
  const payGap = findHighLowGap(payStats);
  if (payGap) {
    gaps.push({
      id: 'payBand',
      gap: payGap.gap,
      highLabel: payGap.high.label,
      lowLabel: payGap.low.label,
      highRate: payGap.high.rate,
      lowRate: payGap.low.rate,
      highCount: payGap.high.count,
      isOverlapNoteNeeded: true,
      sentence: `Pay band is associated with a ${payGap.gap.toFixed(1)}-point spread: ${payGap.high.label} shows ${payGap.high.rate.toFixed(1)}% attrition (${payGap.high.exits} of ${payGap.high.count}) versus ${payGap.low.rate.toFixed(1)}% in ${payGap.low.label} (${payGap.low.exits} of ${payGap.low.count}). Note that pay band and job level overlap closely.`,
    });
  }

  // 7. Job Satisfaction 1-2 vs 3-5
  const jsLow = records.filter((r) => r.Job_Satisfaction >= 1 && r.Job_Satisfaction <= 2);
  const jsHigh = records.filter((r) => r.Job_Satisfaction >= 3 && r.Job_Satisfaction <= 5);
  const jsLowKpi = computeKpis(jsLow);
  const jsHighKpi = computeKpis(jsHigh);
  const jsGap = findBinaryGap(
    {
      key: '1-2',
      label: 'Job satisfaction 1–2',
      count: jsLowKpi.headcount,
      exits: jsLowKpi.exits,
      rate: jsLowKpi.attritionRate,
      voluntaryExits: jsLowKpi.voluntaryExits,
    },
    {
      key: '3-5',
      label: 'Job satisfaction 3–5',
      count: jsHighKpi.headcount,
      exits: jsHighKpi.exits,
      rate: jsHighKpi.attritionRate,
      voluntaryExits: jsHighKpi.voluntaryExits,
    }
  );
  if (jsGap) {
    gaps.push({
      id: 'jobSatisfaction',
      gap: jsGap.gap,
      highLabel: jsGap.high.label,
      lowLabel: jsGap.low.label,
      highRate: jsGap.high.rate,
      lowRate: jsGap.low.rate,
      highCount: jsGap.high.count,
      sentence: `Job satisfaction is associated with a ${jsGap.gap.toFixed(1)}-point difference: ${jsGap.high.label} records ${jsGap.high.rate.toFixed(1)}% attrition (${jsGap.high.exits} of ${jsGap.high.count}) vs ${jsGap.low.rate.toFixed(1)}% for ${jsGap.low.label} (${jsGap.low.exits} of ${jsGap.low.count}).`,
    });
  }

  // 8. Work-Life Balance 1-2 vs 3-5
  const wlbLow = records.filter((r) => r.Work_Life_Balance >= 1 && r.Work_Life_Balance <= 2);
  const wlbHigh = records.filter((r) => r.Work_Life_Balance >= 3 && r.Work_Life_Balance <= 5);
  const wlbLowKpi = computeKpis(wlbLow);
  const wlbHighKpi = computeKpis(wlbHigh);
  const wlbGap = findBinaryGap(
    {
      key: '1-2',
      label: 'Work-life balance 1–2',
      count: wlbLowKpi.headcount,
      exits: wlbLowKpi.exits,
      rate: wlbLowKpi.attritionRate,
      voluntaryExits: wlbLowKpi.voluntaryExits,
    },
    {
      key: '3-5',
      label: 'Work-life balance 3–5',
      count: wlbHighKpi.headcount,
      exits: wlbHighKpi.exits,
      rate: wlbHighKpi.attritionRate,
      voluntaryExits: wlbHighKpi.voluntaryExits,
    }
  );
  if (wlbGap) {
    gaps.push({
      id: 'workLifeBalance',
      gap: wlbGap.gap,
      highLabel: wlbGap.high.label,
      lowLabel: wlbGap.low.label,
      highRate: wlbGap.high.rate,
      lowRate: wlbGap.low.rate,
      highCount: wlbGap.high.count,
      sentence: `Work-life balance is associated with a ${wlbGap.gap.toFixed(1)}-point spread: ${wlbGap.high.label} sees ${wlbGap.high.rate.toFixed(1)}% attrition (${wlbGap.high.exits} of ${wlbGap.high.count}) compared with ${wlbGap.low.rate.toFixed(1)}% for ${wlbGap.low.label} (${wlbGap.low.exits} of ${wlbGap.low.count}).`,
    });
  }

  // 9. Tenure band
  const tenureStats = computeGroupStats(
    records,
    (r) => getTenureBand(r.Tenure_Years),
    ['Up to 1 yr', '1–3 yrs', '3–5 yrs', 'Over 5 yrs']
  );
  const tenureGap = findHighLowGap(tenureStats);
  if (tenureGap) {
    gaps.push({
      id: 'tenure',
      gap: tenureGap.gap,
      highLabel: tenureGap.high.label,
      lowLabel: tenureGap.low.label,
      highRate: tenureGap.high.rate,
      lowRate: tenureGap.low.rate,
      highCount: tenureGap.high.count,
      sentence: `Tenure band is associated with a ${tenureGap.gap.toFixed(1)}-point difference: ${tenureGap.high.label} shows ${tenureGap.high.rate.toFixed(1)}% attrition (${tenureGap.high.exits} of ${tenureGap.high.count}) versus ${tenureGap.low.rate.toFixed(1)}% in ${tenureGap.low.label} (${tenureGap.low.exits} of ${tenureGap.low.count}).`,
    });
  }

  // Sort gaps largest first
  const sortedGaps = [...gaps].sort((a, b) => b.gap - a.gap);
  const insights = sortedGaps.map((g) => g.sentence);

  // Ensure pay & job level overlap note is present if jobLevel appeared without payBand
  const hasJobLevel = sortedGaps.some((g) => g.id === 'jobLevel');
  const hasPayBand = sortedGaps.some((g) => g.id === 'payBand');
  if (hasJobLevel && !hasPayBand) {
    insights.push('Note that pay band and job level overlap closely across organizational tiers.');
  }

  if (insights.length === 0 && kpis.headcount > 0) {
    insights.push(
      'No single factor with at least 15 employees per group shows more than a 5-point attrition gap in this selection.'
    );
  }

  // Strong performers line (always added when headcount > 0)
  let strongPerformerLine = '';
  if (strong.count === 0) {
    strongPerformerLine = 'Strong performers (Performance Rating 4–5): none in the current selection.';
  } else if (strong.exits === 0) {
    strongPerformerLine = `Strong performers (Rating 4–5): 0 of ${strong.count.toLocaleString()} left (0.0% vs ${kpis.attritionRate.toFixed(1)}% overall in this selection).`;
  } else {
    const reasonsText = strong.topReasons
      .map((r) => `${r.reason} (${r.count})`)
      .join(', ');
    strongPerformerLine = `Strong performers (Rating 4–5): ${strong.exits.toLocaleString()} of ${strong.count.toLocaleString()} left (${strong.attritionRate.toFixed(1)}% vs ${kpis.attritionRate.toFixed(1)}% in this selection, ${strong.voluntaryShare.toFixed(1)}% voluntary); top exit reasons are ${reasonsText}.`;
  }

  // Build 3 Recommended Actions from top qualifying gaps + fallbacks
  const actions: ActionRecommendation[] = [];
  const usedIds = new Set<string>();

  for (const g of sortedGaps) {
    if (actions.length >= 3) break;
    if (usedIds.has(g.id)) continue;

    if (g.id === 'overtime') {
      usedIds.add('overtime');
      actions.push({
        id: 'act-overtime',
        category: 'Workload & Overtime',
        title: 'Rebalance sustained overtime across high-load teams',
        description:
          'Audit recurring overtime queues, introduce shift handoff buffers or temp capacity during peak cycles, and cap consecutive overtime weeks.',
        successMeasure: `Attrition among employees on overtime falls from ${g.highRate.toFixed(1)}% toward ${g.lowRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'managerRating') {
      usedIds.add('managerRating');
      actions.push({
        id: 'act-manager',
        category: 'Manager Support',
        title: 'Coach and support managers in lower-rated teams',
        description:
          'Pair teams in the rating 1–2 bracket with structured 1:1 check-in playbooks, upward feedback loops, and targeted leadership coaching.',
        successMeasure: `Attrition in manager-rating 1–2 groups drops from ${g.highRate.toFixed(1)}% toward the rating 4–5 benchmark of ${g.lowRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'payBand') {
      usedIds.add('payBand');
      actions.push({
        id: 'act-pay',
        category: 'Compensation',
        title: `Benchmark pay for the ${g.highLabel} band`,
        description: `Review market percentiles and role progression paths for ${g.highLabel} (keeping in mind pay band overlaps with job level) and address critical market gaps at review cycles.`,
        successMeasure: `Attrition in the ${g.highLabel} pay band moves from ${g.highRate.toFixed(1)}% toward ${Math.max(g.lowRate, kpis.attritionRate - 4).toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'department') {
      usedIds.add('department');
      actions.push({
        id: 'act-dept',
        category: 'Department Focus',
        title: `Run a focused retention sprint in ${g.highLabel}`,
        description: `Partner with ${g.highLabel} leads to review workload ratios, role expectations, and top exit reasons across the ${g.highCount.toLocaleString()}-person group.`,
        successMeasure: `${g.highLabel} attrition declines from ${g.highRate.toFixed(1)}% toward the selection average of ${kpis.attritionRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'jobLevel') {
      usedIds.add('jobLevel');
      actions.push({
        id: 'act-level',
        category: 'Career Progression',
        title: `Strengthen support and progression for ${g.highLabel}`,
        description: `Clarify skill milestones, mentoring, and compensation bands (overlapping with pay tier) for ${g.highLabel} cohorts where turnover is highest.`,
        successMeasure: `${g.highLabel} attrition decreases from ${g.highRate.toFixed(1)}% toward ${Math.max(g.lowRate, kpis.attritionRate - 4).toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'workLifeBalance') {
      usedIds.add('workLifeBalance');
      actions.push({
        id: 'act-wlb',
        category: 'Work-Life Balance',
        title: 'Protect recovery time in low work-life balance teams',
        description:
          'Establish quiet focus hours, predictable on-call rotations, and flexible scheduling guidelines where work-life balance scores sit at 1–2.',
        successMeasure: `Attrition in the work-life balance 1–2 group falls from ${g.highRate.toFixed(1)}% toward ${g.lowRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'jobSatisfaction') {
      usedIds.add('jobSatisfaction');
      actions.push({
        id: 'act-js',
        category: 'Role Engagement',
        title: 'Address friction in low job-satisfaction cohorts',
        description:
          'Conduct structured team listening sessions on tooling, role clarity, and growth paths for groups scoring 1–2 on job satisfaction.',
        successMeasure: `Attrition in job-satisfaction 1–2 cohorts moves from ${g.highRate.toFixed(1)}% toward ${g.lowRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'location') {
      usedIds.add('location');
      actions.push({
        id: 'act-loc',
        category: 'Site Operations',
        title: `Review local workplace conditions in ${g.highLabel}`,
        description: `Assess hybrid flexibility, commute support, and local leadership practices in ${g.highLabel} (${g.highCount.toLocaleString()} employees).`,
        successMeasure: `${g.highLabel} attrition declines from ${g.highRate.toFixed(1)}% toward ${g.lowRate.toFixed(1)}% within two quarters.`,
      });
    } else if (g.id === 'tenure') {
      usedIds.add('tenure');
      actions.push({
        id: 'act-tenure',
        category: 'Tenure Milestones',
        title: `Add structured check-ins for the ${g.highLabel} cohort`,
        description: `Introduce milestone career conversations and onboarding/growth refreshers tailored to employees in the ${g.highLabel} tenure window.`,
        successMeasure: `Attrition in the ${g.highLabel} cohort drops from ${g.highRate.toFixed(1)}% toward ${Math.max(g.lowRate, kpis.attritionRate - 4).toFixed(1)}% within two quarters.`,
      });
    }
  }

  // Fallback actions so even small or uniform selections always receive 3 actionable cards
  const topReason = strong.topReasons[0]?.reason || computeExitReasons(records).reasons[0]?.reason || 'top exit reasons';
  const targetStrongRate = Math.max(0, strong.attritionRate - Math.max(3, strong.attritionRate * 0.25));

  if (actions.length < 3) {
    actions.push({
      id: 'act-strong-stay',
      category: 'Strong Performers',
      title: 'Hold structured stay interviews with strong performers',
      description: `Prioritize proactive team-level stay conversations across Rating 4–5 cohorts, focusing on ${topReason.toLowerCase()} and internal mobility.`,
      successMeasure:
        strong.count > 0
          ? `Strong-performer attrition moves from ${strong.attritionRate.toFixed(1)}% to ${targetStrongRate.toFixed(1)}% within two quarters.`
          : 'Maintain strong-performer voluntary attrition below 10.0% over the next two quarters.',
    });
  }

  if (actions.length < 3) {
    const overallTarget = Math.max(0, kpis.attritionRate - Math.max(3, kpis.attritionRate * 0.2));
    actions.push({
      id: 'act-exit-loop',
      category: 'Retention Feedback',
      title: `Close the loop on ${topReason.toLowerCase()}`,
      description:
        'Convert exit-interview themes into quarterly department action plans tracked by HR and business leads.',
      successMeasure: `Overall attrition in this selection improves from ${kpis.attritionRate.toFixed(1)}% to ${overallTarget.toFixed(1)}% within two quarters.`,
    });
  }

  if (actions.length < 3) {
    const volTarget = Math.max(0, kpis.voluntaryShare - 5);
    actions.push({
      id: 'act-pulse',
      category: 'Early Signals',
      title: 'Track quarterly manager & workload pulse trends',
      description:
        'Pair quarterly engagement check-ins on work-life balance and manager support with early team-level workload adjustments.',
      successMeasure:
        kpis.exits > 0
          ? `Voluntary share of exits declines from ${kpis.voluntaryShare.toFixed(1)}% toward ${volTarget.toFixed(1)}% within two quarters.`
          : 'Sustain voluntary attrition under 12.0% across the next two quarters.',
    });
  }

  return {
    headline,
    context,
    isSmallGroup,
    insights,
    strongPerformerLine,
    actions: actions.slice(0, 3),
    footnote: 'Associations in the data, not proven causes. Groups under 15 employees are not called out.',
  };
}
