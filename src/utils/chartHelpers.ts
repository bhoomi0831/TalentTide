import { Plugin } from 'chart.js';

function lerp(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, x)).toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Maps an attrition rate onto the Ocean Sunset spectrum:
 * Mint (#2ee6a8) -> Sunflower (#ffc94d) -> Coral (#ff6b6b)
 */
export function getAttritionColor(
  rate: number,
  minRate: number,
  maxRate: number,
  alpha = 0.9
): string {
  // Mint: #2ee6a8 (46, 230, 168)
  // Sunflower: #ffc94d (255, 201, 77)
  // Coral: #ff6b6b (255, 107, 107)
  let t = 0.5;
  if (maxRate - minRate > 0.01) {
    t = (rate - minRate) / (maxRate - minRate);
  } else {
    t = rate <= 15 ? 0.1 : rate <= 25 ? 0.5 : 0.9;
  }
  t = Math.max(0, Math.min(1, t));

  let r: number;
  let g: number;
  let b: number;
  if (t <= 0.5) {
    const localT = t * 2;
    r = lerp(46, 255, localT);
    g = lerp(230, 201, localT);
    b = lerp(168, 77, localT);
  } else {
    const localT = (t - 0.5) * 2;
    r = lerp(255, 255, localT);
    g = lerp(201, 107, localT);
    b = lerp(77, 107, localT);
  }

  if (alpha >= 1) return rgbToHex(r, g, b);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export interface AverageLineOptions {
  value: number;
  orientation: 'horizontal' | 'vertical';
  lineColor: string;
  labelBg: string;
  labelColor: string;
  label: string;
}

export const averageLinePlugin: Plugin = {
  id: 'averageLine',
  afterDatasetsDraw(chart) {
    const opts = (chart.options.plugins as Record<string, unknown> | undefined)
      ?.averageLine as AverageLineOptions | undefined;
    if (!opts || !Number.isFinite(opts.value)) return;

    const { ctx, chartArea, scales } = chart;
    if (!chartArea) return;

    ctx.save();
    ctx.strokeStyle = opts.lineColor;
    ctx.lineWidth = 1.75;
    ctx.setLineDash([6, 4]);

    if (opts.orientation === 'horizontal') {
      const yScale = scales.y;
      if (!yScale) {
        ctx.restore();
        return;
      }
      const y = yScale.getPixelForValue(opts.value);
      if (y >= chartArea.top - 2 && y <= chartArea.bottom + 2) {
        ctx.beginPath();
        ctx.moveTo(chartArea.left, y);
        ctx.lineTo(chartArea.right, y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.font = '600 11px "JetBrains Mono", monospace';
        const textWidth = ctx.measureText(opts.label).width;
        const padX = 6;
        const boxW = textWidth + padX * 2;
        const boxH = 18;
        const bx = Math.max(chartArea.left + 4, chartArea.right - boxW - 4);
        const by = y - boxH - 4 >= chartArea.top ? y - boxH - 4 : y + 4;

        ctx.fillStyle = opts.labelBg;
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.fillStyle = opts.labelColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(opts.label, bx + padX, by + boxH / 2);
      }
    } else {
      const xScale = scales.x;
      if (!xScale) {
        ctx.restore();
        return;
      }
      const x = xScale.getPixelForValue(opts.value);
      if (x >= chartArea.left - 2 && x <= chartArea.right + 2) {
        ctx.beginPath();
        ctx.moveTo(x, chartArea.top);
        ctx.lineTo(x, chartArea.bottom);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.font = '600 11px "JetBrains Mono", monospace';
        const textWidth = ctx.measureText(opts.label).width;
        const padX = 6;
        const boxW = textWidth + padX * 2;
        const boxH = 18;
        const bx =
          x + 6 + boxW <= chartArea.right ? x + 6 : Math.max(chartArea.left + 4, x - boxW - 6);
        const by = chartArea.top + 4;

        ctx.fillStyle = opts.labelBg;
        ctx.fillRect(bx, by, boxW, boxH);
        ctx.fillStyle = opts.labelColor;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(opts.label, bx + padX, by + boxH / 2);
      }
    }

    ctx.restore();
  },
};

export interface DoughnutCenterOptions {
  total: number;
  label: string;
  valueColor: string;
  labelColor: string;
}

export const doughnutCenterPlugin: Plugin = {
  id: 'doughnutCenter',
  afterDraw(chart) {
    const opts = (chart.options.plugins as Record<string, unknown> | undefined)
      ?.doughnutCenter as DoughnutCenterOptions | undefined;
    if (!opts) return;

    const meta = chart.getDatasetMeta(0);
    if (!meta || !meta.data || meta.data.length === 0) return;

    const firstArc = meta.data[0] as unknown as { x: number; y: number };
    const cx = firstArc.x;
    const cy = firstArc.y;

    const { ctx } = chart;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    ctx.font = '700 26px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = opts.valueColor;
    ctx.fillText(opts.total.toLocaleString(), cx, cy - 8);

    ctx.font = '500 11px "DM Sans", system-ui, sans-serif';
    ctx.fillStyle = opts.labelColor;
    ctx.fillText(opts.label, cx, cy + 14);
    ctx.restore();
  },
};

export const DOUGHNUT_PALETTE = [
  '#ff6b6b', // coral
  '#4cc9f0', // sky
  '#ffc94d', // sunflower
  '#2ee6a8', // mint
  '#a78bfa', // lavender
  '#fb923c', // sunset orange
  '#38bdf8', // cerulean
  '#f472b6', // flamingo
];
