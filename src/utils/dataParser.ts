import * as XLSX from 'xlsx';
import { EmployeeRecord, REQUIRED_COLUMNS } from '../types/hr';

export interface ParseResult {
  ok: boolean;
  records: EmployeeRecord[];
  missingColumns: string[];
  error?: string;
  sourceName?: string;
}

const MONTH_ABBR: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

function toNum(val: unknown, fallback = 0): number {
  if (typeof val === 'number') return Number.isFinite(val) ? val : fallback;
  if (typeof val === 'string') {
    const cleaned = val.trim().replace(/,/g, '');
    if (!cleaned) return fallback;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

function toStr(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

function formatExcelDateSerial(serial: number): string {
  const parsed = XLSX.SSF.parse_date_code(serial);
  if (!parsed || !parsed.y || !parsed.m || !parsed.d) return '';
  return `${parsed.y}-${String(parsed.m).padStart(2, '0')}-${String(parsed.d).padStart(2, '0')}`;
}

export function parseExitMonthKey(rawDate: string): string | null {
  const s = rawDate.trim();
  if (!s) return null;

  // YYYY-MM-DD or YYYY/MM/DD
  let m = s.match(/^(\d{4})[-/](\d{1,2})(?:[-/](\d{1,2}))?/);
  if (m) {
    const yr = Number(m[1]);
    const mo = Number(m[2]);
    if (mo >= 1 && mo <= 12) {
      return `${yr}-${String(mo).padStart(2, '0')}`;
    }
  }

  // DD-MM-YYYY or DD/MM/YYYY or MM/DD/YYYY
  m = s.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{2,4})$/);
  if (m) {
    const a = Number(m[1]);
    const b = Number(m[2]);
    let yr = Number(m[3]);
    if (yr < 100) yr += 2000;
    // Prefer DD/MM/YYYY unless second number > 12 (MM/DD/YYYY)
    let mo = b;
    if (b > 12 && a <= 12) {
      mo = a;
    }
    if (mo >= 1 && mo <= 12) {
      return `${yr}-${String(mo).padStart(2, '0')}`;
    }
  }

  // DD-MMM-YYYY or DD MMM YYYY
  m = s.match(/^(\d{1,2})[-\s]([A-Za-z]+)[-\s](\d{2,4})$/);
  if (m) {
    const mo = MONTH_ABBR[m[2].toLowerCase()];
    let yr = Number(m[3]);
    if (yr < 100) yr += 2000;
    if (mo) return `${yr}-${String(mo).padStart(2, '0')}`;
  }

  // MMM-YYYY or MMM YYYY
  m = s.match(/^([A-Za-z]+)[-\s](\d{4})$/);
  if (m) {
    const mo = MONTH_ABBR[m[1].toLowerCase()];
    const yr = Number(m[2]);
    if (mo) return `${yr}-${String(mo).padStart(2, '0')}`;
  }

  const dt = new Date(s);
  if (!Number.isNaN(dt.getTime())) {
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }

  return null;
}

function normalizeRecord(raw: Record<string, unknown>): EmployeeRecord {
  const attritionRaw = toStr(raw.Attrition);
  const isAttrition = attritionRaw.toLowerCase() === 'yes';

  const overtimeRaw = toStr(raw.Overtime);
  const isOvertime = overtimeRaw.toLowerCase() === 'yes';

  const exitTypeRaw = toStr(raw.Exit_Type);
  const exitTypeLower = exitTypeRaw.toLowerCase();
  const isVoluntary = isAttrition && exitTypeLower === 'voluntary';
  const isInvoluntary = isAttrition && exitTypeLower === 'involuntary';

  let exitDateStr = '';
  if (typeof raw.Exit_Date === 'number' && raw.Exit_Date > 10000) {
    exitDateStr = formatExcelDateSerial(raw.Exit_Date);
  } else {
    exitDateStr = toStr(raw.Exit_Date);
  }

  const exitMonthKey = isAttrition ? parseExitMonthKey(exitDateStr) : null;

  return {
    Employee_ID: toStr(raw.Employee_ID),
    Department: toStr(raw.Department) || 'Unassigned',
    Job_Level: toStr(raw.Job_Level) || 'Unassigned',
    Location: toStr(raw.Location) || 'Unassigned',
    Gender: toStr(raw.Gender),
    Age: toNum(raw.Age, 0),
    Tenure_Years: toNum(raw.Tenure_Years, 0),
    Annual_CTC_Lakh: toNum(raw.Annual_CTC_Lakh, 0),
    Work_Mode: toStr(raw.Work_Mode) || 'Unassigned',
    Commute_Minutes: toNum(raw.Commute_Minutes, 0),
    Overtime: isOvertime ? 'Yes' : overtimeRaw.toLowerCase() === 'no' ? 'No' : overtimeRaw || 'No',
    Job_Satisfaction: toNum(raw.Job_Satisfaction, 0),
    Work_Life_Balance: toNum(raw.Work_Life_Balance, 0),
    Manager_Rating: toNum(raw.Manager_Rating, 0),
    Performance_Rating: toNum(raw.Performance_Rating, 0),
    Years_Since_Promotion: toNum(raw.Years_Since_Promotion, 0),
    Training_Hours: toNum(raw.Training_Hours, 0),
    Attrition: isAttrition ? 'Yes' : attritionRaw.toLowerCase() === 'no' ? 'No' : attritionRaw || 'No',
    Exit_Date: exitDateStr,
    Exit_Type: exitTypeRaw,
    Exit_Reason: toStr(raw.Exit_Reason),
    isAttrition,
    isVoluntary,
    isInvoluntary,
    isOvertime,
    exitMonthKey,
  };
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, escaped quotes, BOM, and CRLF/LF.
 */
export function parseCsvMatrix(text: string): string[][] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  // Filter out completely blank trailing lines
  return rows.filter((row) => row.some((cell) => cell.trim() !== ''));
}

function validateHeaders(headers: string[]): {
  missingColumns: string[];
  colIndexMap: Map<string, number>;
} {
  const trimmedHeaders = headers.map((h) => h.trim());
  const colIndexMap = new Map<string, number>();

  trimmedHeaders.forEach((h, idx) => {
    if (h && !colIndexMap.has(h)) {
      colIndexMap.set(h, idx);
    }
  });

  const missingColumns = REQUIRED_COLUMNS.filter((col) => !colIndexMap.has(col));
  return { missingColumns, colIndexMap };
}

export function parseCsvString(csvText: string, sourceName = 'hr_data.csv'): ParseResult {
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length === 0) {
    return {
      ok: false,
      records: [],
      missingColumns: [...REQUIRED_COLUMNS],
      error: `The file "${sourceName}" appears to be empty. Missing columns: ${REQUIRED_COLUMNS.join(', ')}.`,
      sourceName,
    };
  }

  const headers = matrix[0];
  const { missingColumns, colIndexMap } = validateHeaders(headers);

  if (missingColumns.length > 0) {
    return {
      ok: false,
      records: [],
      missingColumns,
      error: `Missing required column${missingColumns.length > 1 ? 's' : ''} in "${sourceName}": ${missingColumns.join(', ')}.`,
      sourceName,
    };
  }

  const records: EmployeeRecord[] = [];
  for (let r = 1; r < matrix.length; r++) {
    const row = matrix[r];
    if (!row || row.every((c) => c.trim() === '')) continue;
    const rawObj: Record<string, unknown> = {};
    for (const col of REQUIRED_COLUMNS) {
      const idx = colIndexMap.get(col);
      rawObj[col] = idx !== undefined ? row[idx] ?? '' : '';
    }
    if (!toStr(rawObj.Employee_ID)) continue;
    records.push(normalizeRecord(rawObj));
  }

  return {
    ok: true,
    records,
    missingColumns: [],
    sourceName,
  };
}

export async function parseUploadedFile(file: File): Promise<ParseResult> {
  const lower = file.name.toLowerCase();

  if (lower.endsWith('.csv')) {
    const text = await file.text();
    return parseCsvString(text, file.name);
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        ok: false,
        records: [],
        missingColumns: [...REQUIRED_COLUMNS],
        error: `No worksheets were found inside "${file.name}".`,
        sourceName: file.name,
      };
    }

    // Find the sheet that has both Employee_ID and Attrition columns
    let chosenSheetName = workbook.SheetNames[0];
    let foundTargetSheet = false;

    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' });
      if (!rows || rows.length === 0) continue;
      const headerRow = (rows[0] || []).map((cell) => toStr(cell));
      if (headerRow.includes('Employee_ID') && headerRow.includes('Attrition')) {
        chosenSheetName = sheetName;
        foundTargetSheet = true;
        break;
      }
    }

    const chosenSheet = workbook.Sheets[chosenSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(chosenSheet, { header: 1, defval: '' });

    if (!matrix || matrix.length === 0) {
      return {
        ok: false,
        records: [],
        missingColumns: [...REQUIRED_COLUMNS],
        error: `No header row found in "${file.name}". Missing columns: ${REQUIRED_COLUMNS.join(', ')}.`,
        sourceName: file.name,
      };
    }

    const headers = (matrix[0] || []).map((cell) => toStr(cell));
    const { missingColumns, colIndexMap } = validateHeaders(headers);

    if (missingColumns.length > 0) {
      const sheetNote = foundTargetSheet
        ? `worksheet "${chosenSheetName}"`
        : `any worksheet (checked "${chosenSheetName}")`;
      return {
        ok: false,
        records: [],
        missingColumns,
        error: `Could not validate all 21 columns in ${sheetNote} of "${file.name}". Missing column${missingColumns.length > 1 ? 's' : ''}: ${missingColumns.join(', ')}.`,
        sourceName: file.name,
      };
    }

    const records: EmployeeRecord[] = [];
    for (let r = 1; r < matrix.length; r++) {
      const row = matrix[r];
      if (!row || row.every((c) => toStr(c) === '')) continue;
      const rawObj: Record<string, unknown> = {};
      for (const col of REQUIRED_COLUMNS) {
        const idx = colIndexMap.get(col);
        rawObj[col] = idx !== undefined ? row[idx] ?? '' : '';
      }
      if (!toStr(rawObj.Employee_ID)) continue;
      records.push(normalizeRecord(rawObj));
    }

    return {
      ok: true,
      records,
      missingColumns: [],
      sourceName: `${file.name} (${chosenSheetName})`,
    };
  }

  return {
    ok: false,
    records: [],
    missingColumns: [],
    error: `Unsupported file type "${file.name}". Please upload an .xlsx or .csv file.`,
    sourceName: file.name,
  };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportFilteredCsv(records: EmployeeRecord[], filename = 'talenttide_filtered_data.csv'): void {
  const headerLine = REQUIRED_COLUMNS.join(',');
  const lines = records.map((rec) =>
    REQUIRED_COLUMNS.map((col) => escapeCsvCell(rec[col])).join(',')
  );
  const csvContent = [headerLine, ...lines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
