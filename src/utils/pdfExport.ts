import { Chart, ChartConfiguration, ChartType, Plugin, registerables } from 'chart.js';
import { jsPDF } from 'jspdf';

Chart.register(...registerables);
import { DriverKey, EmployeeRecord, FilterState } from '../types/hr';
import {
  computeDeptOrLocationStats,
  computeDriverStats,
  computeExitReasons,
  computeJobLevelStats,
  computeKpis,
  computeManagerOvertimeStats,
  computeMonthlyExits,
  computeStrongPerformers,
  describeFilters,
  generateStory,
} from './analytics';
import {
  averageLinePlugin,
  DOUGHNUT_PALETTE,
  doughnutCenterPlugin,
  getAttritionColor,
} from './chartHelpers';

export function sanitizePdfText(text: string): string {
  return text
    .replace(/₹/g, 'Rs ')
    .replace(/→/g, '->')
    .replace(/[—–]/g, '-')
    .replace(/▲/g, '+')
    .replace(/▼/g, '-')
    .replace(/·/g, '|')
    .replace(/\u2022/g, '-');
}

function renderOffscreenChart<T extends ChartType>(
  config: ChartConfiguration<T>,
  width = 760,
  height = 420
): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Solid white background plugin for crisp PDF output
  const whiteBgPlugin: Plugin<T> = {
    id: 'pdfWhiteBg',
    beforeDraw(chart) {
      const c = chart.ctx;
      c.save();
      c.fillStyle = '#ffffff';
      c.fillRect(0, 0, chart.width, chart.height);
      c.restore();
    },
  };

  const chart = new Chart(ctx, {
    ...config,
    plugins: [...((config.plugins ?? []) as Plugin<T>[]), whiteBgPlugin],
    options: {
      ...(config.options ?? {}),
      responsive: false,
      animation: false,
      devicePixelRatio: 2,
    } as ChartConfiguration<T>['options'],
  });

  const dataUrl = canvas.toDataURL('image/png', 1.0);
  chart.destroy();
  return dataUrl;
}

export async function exportStoryPdf(
  filteredRecords: EmployeeRecord[],
  filters: FilterState,
  deptOrLocMode: 'department' | 'location',
  activeDriver: DriverKey
): Promise<void> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageW = doc.internal.pageSize.getWidth(); // 210
  const pageH = doc.internal.pageSize.getHeight(); // 297
  const margin = 14;
  const contentW = pageW - margin * 2;

  const kpis = computeKpis(filteredRecords);
  const story = generateStory(filteredRecords);
  const strong = computeStrongPerformers(filteredRecords);
  const filterText = sanitizePdfText(describeFilters(filters));
  const dateStr = new Date().toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  // Paint pure white page background
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  let y = 14;

  // Header bar accent on white
  doc.setFillColor(79, 70, 229);
  doc.rect(margin, y, contentW, 1.5, 'F');
  y += 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('TalentTide - AttritionLens: HR Attrition Story Desk', margin, y);
  y += 5.5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text(
    sanitizePdfText(`Generated: ${dateStr}  |  Period: 1 Apr 2025 - 31 Mar 2026`),
    margin,
    y
  );
  y += 4.5;
  doc.text(`Selection: ${filterText}`, margin, y);
  y += 5;

  // KPI Summary Line
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, 13, 2, 2, 'FD');

  const kpiSummary = sanitizePdfText(
    `Headcount: ${kpis.headcount.toLocaleString()}   |   Exits: ${kpis.exits.toLocaleString()}   |   Attrition Rate: ${kpis.attritionRate.toFixed(1)}%   |   Voluntary: ${kpis.voluntaryShare.toFixed(1)}%   |   Avg Leaver Tenure: ${kpis.avgLeaverTenure.toFixed(2)} yrs (Stayers: ${kpis.avgStayerTenure.toFixed(2)} yrs)`
  );
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(30, 41, 59);
  const kpiLines = doc.splitTextToSize(kpiSummary, contentW - 6);
  doc.text(kpiLines, margin + 3, y + 5.5);
  y += 17;

  // Helper to ensure space
  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 14) {
      doc.addPage('a4', 'portrait');
      doc.setFillColor(255, 255, 255);
      doc.rect(0, 0, pageW, pageH, 'F');
      y = 14;
    }
  };

  // Headline
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 27, 75);
  const headlineLines = doc.splitTextToSize(sanitizePdfText(story.headline), contentW);
  ensureSpace(headlineLines.length * 5.2 + 4);
  doc.text(headlineLines, margin, y);
  y += headlineLines.length * 5.2 + 3.5;

  // Context Box (Blue tint on white)
  const contextLines = doc.splitTextToSize(sanitizePdfText(story.context), contentW - 8);
  const contextBoxH = contextLines.length * 4.2 + 10;
  ensureSpace(contextBoxH + 3);
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(147, 197, 253);
  doc.roundedRect(margin, y, contentW, contextBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 64, 175);
  doc.text('CONTEXT', margin + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(30, 41, 59);
  doc.text(contextLines, margin + 4, y + 10.5);
  y += contextBoxH + 4;

  // Insight Box (Purple tint on white)
  const insightItems = [...story.insights, story.strongPerformerLine].map((s) =>
    sanitizePdfText(`- ${s}`)
  );
  const wrappedInsights: string[] = [];
  doc.setFontSize(8.6);
  for (const item of insightItems) {
    const lines = doc.splitTextToSize(item, contentW - 8);
    wrappedInsights.push(...lines);
  }
  const insightBoxH = wrappedInsights.length * 4.0 + 11;
  ensureSpace(insightBoxH + 3);
  doc.setFillColor(250, 245, 255);
  doc.setDrawColor(216, 180, 254);
  doc.roundedRect(margin, y, contentW, insightBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(107, 33, 168);
  doc.text('INSIGHT', margin + 4, y + 5.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(30, 41, 59);
  doc.text(wrappedInsights, margin + 4, y + 10.5);
  y += insightBoxH + 4.5;

  // Recommended Actions (Green)
  ensureSpace(22);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(6, 95, 70);
  doc.text('RECOMMENDED ACTIONS', margin, y);
  y += 3.5;

  for (let i = 0; i < story.actions.length; i++) {
    const act = story.actions[i];
    const titleStr = sanitizePdfText(`${i + 1}. ${act.title} (${act.category})`);
    const descLines = doc.splitTextToSize(sanitizePdfText(act.description), contentW - 8);
    const measureLines = doc.splitTextToSize(
      sanitizePdfText(`Success measure: ${act.successMeasure}`),
      contentW - 8
    );
    const boxH = 8 + descLines.length * 3.8 + measureLines.length * 3.8 + 4;
    ensureSpace(boxH + 2.5);

    doc.setFillColor(236, 253, 245);
    doc.setDrawColor(110, 231, 183);
    doc.roundedRect(margin, y, contentW, boxH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(6, 78, 59);
    doc.text(titleStr, margin + 4, y + 5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(30, 41, 59);
    doc.text(descLines, margin + 4, y + 9.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(4, 120, 87);
    doc.text(measureLines, margin + 4, y + 9.5 + descLines.length * 3.8 + 1);

    y += boxH + 2.5;
  }

  // Strong Performers Summary
  const strongReasonsStr =
    strong.topReasons.length > 0
      ? strong.topReasons.map((r) => `${r.reason}: ${r.count} (${r.share.toFixed(1)}%)`).join('  |  ')
      : 'None';
  const strongSummaryText = sanitizePdfText(
    `Strong Performers (Rating 4-5): Headcount ${strong.count.toLocaleString()} | Exits ${strong.exits.toLocaleString()} | Attrition ${strong.attritionRate.toFixed(1)}% | Voluntary ${strong.voluntaryShare.toFixed(1)}% | Top Exit Reasons: ${strongReasonsStr}`
  );
  const strongLines = doc.splitTextToSize(strongSummaryText, contentW - 8);
  const strongBoxH = strongLines.length * 4.0 + 9;
  ensureSpace(strongBoxH + 8);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(margin, y, contentW, strongBoxH, 2, 2, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  doc.text('STRONG PERFORMERS SUMMARY', margin + 4, y + 5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.3);
  doc.text(strongLines, margin + 4, y + 9.5);
  y += strongBoxH + 4;

  // Footnote
  ensureSpace(7);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(sanitizePdfText(story.footnote), margin, y);

  // ============================================================================
  // PAGE 2: Chart Images on clean white background
  // ============================================================================
  doc.addPage('a4', 'portrait');
  doc.setFillColor(255, 255, 255);
  doc.rect(0, 0, pageW, pageH, 'F');

  let cy = 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('TalentTide - Chart Evidence', margin, cy);
  cy += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Selection: ${filterText}`, margin, cy);
  cy += 6;

  const avgRate = kpis.attritionRate;
  const avgLabel = `Avg ${avgRate.toFixed(1)}%`;
  const lightGrid = 'rgba(15, 23, 42, 0.08)';
  const lightText = '#1e293b';
  const lightMuted = '#64748b';

  const deptOrLoc = computeDeptOrLocationStats(filteredRecords, deptOrLocMode);
  const jobLvl = computeJobLevelStats(filteredRecords);
  const reasons = computeExitReasons(filteredRecords);
  const mgrOt = computeManagerOvertimeStats(filteredRecords);
  const driver = computeDriverStats(filteredRecords, activeDriver);
  const monthly = computeMonthlyExits(filteredRecords);

  const deptRates = deptOrLoc.stats.map((s) => s.rate);
  const img1 = renderOffscreenChart({
    type: 'bar',
    data: {
      labels: deptOrLoc.stats.map((s) => sanitizePdfText(s.label)),
      datasets: [
        {
          data: deptOrLoc.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: deptOrLoc.stats.map((s) =>
            getAttritionColor(
              s.rate,
              deptRates.length ? Math.min(...deptRates) : 0,
              deptRates.length ? Math.max(...deptRates) : 0,
              0.9
            )
          ),
          borderRadius: 4,
        },
      ],
    },
    plugins: [averageLinePlugin],
    options: {
      indexAxis: 'y',
      plugins: {
        legend: { display: false },
        averageLine: {
          value: avgRate,
          orientation: 'vertical',
          lineColor: '#334155',
          labelBg: '#f1f5f9',
          labelColor: '#0f172a',
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        x: { beginAtZero: true, grid: { color: lightGrid }, ticks: { color: lightMuted } },
        y: { grid: { display: false }, ticks: { color: lightText } },
      },
    },
  });

  const lvlRates = jobLvl.stats.map((s) => s.rate);
  const img2 = renderOffscreenChart({
    type: 'bar',
    data: {
      labels: jobLvl.stats.map((s) => sanitizePdfText(s.label)),
      datasets: [
        {
          data: jobLvl.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: jobLvl.stats.map((s) =>
            getAttritionColor(
              s.rate,
              lvlRates.length ? Math.min(...lvlRates) : 0,
              lvlRates.length ? Math.max(...lvlRates) : 0,
              0.9
            )
          ),
          borderRadius: 4,
        },
      ],
    },
    plugins: [averageLinePlugin],
    options: {
      plugins: {
        legend: { display: false },
        averageLine: {
          value: avgRate,
          orientation: 'horizontal',
          lineColor: '#334155',
          labelBg: '#f1f5f9',
          labelColor: '#0f172a',
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        y: { beginAtZero: true, grid: { color: lightGrid }, ticks: { color: lightMuted } },
        x: { grid: { display: false }, ticks: { color: lightText } },
      },
    },
  });

  const img3 = renderOffscreenChart({
    type: 'doughnut',
    data: {
      labels: reasons.reasons.map((r) => sanitizePdfText(r.reason)),
      datasets: [
        {
          data: reasons.reasons.map((r) => r.count),
          backgroundColor: reasons.reasons.map(
            (_, i) => DOUGHNUT_PALETTE[i % DOUGHNUT_PALETTE.length]
          ),
          borderColor: '#ffffff',
          borderWidth: 2,
        },
      ],
    },
    plugins: [doughnutCenterPlugin],
    options: {
      cutout: '62%',
      plugins: {
        legend: {
          position: 'right',
          labels: { color: lightText, boxWidth: 10, font: { size: 11 } },
        },
        doughnutCenter: {
          total: reasons.totalExits,
          label: 'Total exits',
          valueColor: '#0f172a',
          labelColor: '#64748b',
        },
      } as Record<string, unknown>,
    },
  });

  const img4 = renderOffscreenChart({
    type: 'bar',
    data: {
      labels: mgrOt.ratings.map((r) => `Rating ${r}`),
      datasets: [
        {
          label: 'On overtime',
          data: mgrOt.onOvertime.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: 'rgba(255, 107, 107, 0.9)',
          borderRadius: 4,
        },
        {
          label: 'No overtime',
          data: mgrOt.noOvertime.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: 'rgba(76, 201, 240, 0.9)',
          borderRadius: 4,
        },
      ],
    },
    plugins: [averageLinePlugin],
    options: {
      plugins: {
        legend: { position: 'top', labels: { color: lightText, boxWidth: 10 } },
        averageLine: {
          value: avgRate,
          orientation: 'horizontal',
          lineColor: '#334155',
          labelBg: '#f1f5f9',
          labelColor: '#0f172a',
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        y: { beginAtZero: true, grid: { color: lightGrid }, ticks: { color: lightMuted } },
        x: { grid: { display: false }, ticks: { color: lightText } },
      },
    },
  });

  const drvRates = driver.stats.map((s) => s.rate);
  const img5 = renderOffscreenChart({
    type: 'bar',
    data: {
      labels: driver.stats.map((s) => sanitizePdfText(s.label)),
      datasets: [
        {
          data: driver.stats.map((s) => Number(s.rate.toFixed(1))),
          backgroundColor: driver.stats.map((s) =>
            getAttritionColor(
              s.rate,
              drvRates.length ? Math.min(...drvRates) : 0,
              drvRates.length ? Math.max(...drvRates) : 0,
              0.9
            )
          ),
          borderRadius: 4,
        },
      ],
    },
    plugins: [averageLinePlugin],
    options: {
      plugins: {
        legend: { display: false },
        averageLine: {
          value: avgRate,
          orientation: 'horizontal',
          lineColor: '#334155',
          labelBg: '#f1f5f9',
          labelColor: '#0f172a',
          label: avgLabel,
        },
      } as Record<string, unknown>,
      scales: {
        y: { beginAtZero: true, grid: { color: lightGrid }, ticks: { color: lightMuted } },
        x: { grid: { display: false }, ticks: { color: lightText } },
      },
    },
  });

  const img6 = renderOffscreenChart({
    type: 'line',
    data: {
      labels: monthly.points.map((p) => sanitizePdfText(p.label)),
      datasets: [
        {
          label: 'Voluntary',
          data: monthly.points.map((p) => p.voluntary),
          borderColor: '#ff6b6b',
          backgroundColor: 'rgba(255, 107, 107, 0.14)',
          tension: 0.3,
          fill: true,
        },
        {
          label: 'Involuntary',
          data: monthly.points.map((p) => p.involuntary),
          borderColor: '#0284c7',
          backgroundColor: 'rgba(76, 201, 240, 0.14)',
          tension: 0.3,
          fill: true,
        },
      ],
    },
    options: {
      plugins: {
        legend: { position: 'top', labels: { color: lightText, boxWidth: 10 } },
      },
      scales: {
        y: { beginAtZero: true, grid: { color: lightGrid }, ticks: { color: lightMuted, precision: 0 } },
        x: { grid: { display: false }, ticks: { color: lightText } },
      },
    },
  });

  const chartCards: { title: string; img: string }[] = [
    { title: sanitizePdfText(deptOrLoc.title), img: img1 },
    { title: sanitizePdfText(jobLvl.title), img: img2 },
    { title: sanitizePdfText(reasons.title), img: img3 },
    { title: sanitizePdfText(mgrOt.title), img: img4 },
    { title: sanitizePdfText(driver.title), img: img5 },
    { title: sanitizePdfText(monthly.title), img: img6 },
  ];

  const colGap = 6;
  const rowGap = 6;
  const cardW = (contentW - colGap) / 2;
  const cardH = 82;

  chartCards.forEach((card, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = margin + col * (cardW + colGap);
    const cardY = cy + row * (cardH + rowGap);

    doc.setDrawColor(226, 232, 240);
    doc.setFillColor(255, 255, 255);
    doc.roundedRect(x, cardY, cardW, cardH, 2, 2, 'FD');

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    const titleLines = doc.splitTextToSize(card.title, cardW - 6).slice(0, 2);
    doc.text(titleLines, x + 3, cardY + 5);

    const imgTop = cardY + 12;
    const imgW = cardW - 6;
    const imgH = cardH - 15;
    if (card.img) {
      doc.addImage(card.img, 'PNG', x + 3, imgTop, imgW, imgH);
    }
  });

  doc.save('TalentTide_AttritionLens_Story.pdf');
}
