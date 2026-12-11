import React, { useRef } from 'react';
import { Calculator, Database, FileSpreadsheet, Upload } from 'lucide-react';
import { PageShell } from '../components/PageShell';
import { useHrData } from '../context/HrDataContext';
import { REQUIRED_COLUMNS } from '../types/hr';

const DATA_DICTIONARY: { column: string; format: string; description: string }[] = [
  { column: 'Employee_ID', format: 'String', description: 'Unique employee identifier.' },
  { column: 'Department', format: 'Text', description: 'Business unit or department name.' },
  { column: 'Job_Level', format: 'Text (L1–L4)', description: 'Role tier ordered L1 Entry through L4 Senior Manager.' },
  { column: 'Location', format: 'Text', description: 'Primary office city or site.' },
  { column: 'Gender', format: 'Text', description: 'Recorded demographic field (excluded from Driver Explorer and Story).' },
  { column: 'Age', format: 'Number (years)', description: 'Recorded demographic field (excluded from Driver Explorer and Story).' },
  { column: 'Tenure_Years', format: 'Number (years)', description: 'Years spent with the organization.' },
  { column: 'Annual_CTC_Lakh', format: 'Number (₹ Lakh)', description: 'Annual compensation package in INR Lakhs.' },
  { column: 'Work_Mode', format: 'Onsite / Hybrid / Remote', description: 'Primary work arrangement.' },
  { column: 'Commute_Minutes', format: 'Number (minutes)', description: 'One-way commute duration in minutes.' },
  { column: 'Overtime', format: 'Yes / No', description: 'Whether the employee regularly works overtime.' },
  { column: 'Job_Satisfaction', format: 'Scale 1–5', description: 'Self-reported job satisfaction score (1 = low, 5 = high).' },
  { column: 'Work_Life_Balance', format: 'Scale 1–5', description: 'Work-life balance rating (1 = low, 5 = high).' },
  { column: 'Manager_Rating', format: 'Scale 1–5', description: 'Team rating of direct manager effectiveness.' },
  { column: 'Performance_Rating', format: 'Scale 1–5', description: 'Annual performance score; 4–5 indicates Strong Performers.' },
  { column: 'Years_Since_Promotion', format: 'Number (years)', description: 'Years since last promotion (shown for reference only; omitted from story).' },
  { column: 'Training_Hours', format: 'Number (hours)', description: 'Training hours completed during the period.' },
  { column: 'Attrition', format: 'Yes / No', description: 'Exit indicator during 1 Apr 2025 – 31 Mar 2026.' },
  { column: 'Exit_Date', format: 'Date', description: 'Departure date for employees with Attrition = Yes.' },
  { column: 'Exit_Type', format: 'Voluntary / Involuntary', description: 'Whether the exit was employee-initiated or company-initiated.' },
  { column: 'Exit_Reason', format: 'Text', description: 'Primary exit reason recorded during offboarding.' },
];

export function DataPage() {
  const {
    records,
    filteredRecords,
    dataSourceLabel,
    uploadFile,
    loadBuiltInData,
    downloadCsv,
    selectionKpis,
  } = useHrData();

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void uploadFile(file);
    e.target.value = '';
  };

  return (
    <PageShell showFilterBar={false} requireData={false}>
      <div className="space-y-1">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold sunset-gradient-text-light">
          Data Upload, Dictionary & Methodology
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Upload an Excel (.xlsx) or CSV file, restore built-in data from <code className="font-mono-tabular text-xs">public/hr_data.csv</code>, and review every formula behind the desk.
        </p>
      </div>

      {/* Upload & Dataset Controls */}
      <section className="ocean-glass ocean-card-glow p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0b1e2d] dark:text-white">
              Active Dataset
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1 tabular-nums">
              Source: <span className="font-semibold text-[#0b1e2d] dark:text-white">{dataSourceLabel}</span>{' '}
              · {records.length.toLocaleString()} total rows · {filteredRecords.length.toLocaleString()} in current filter · {selectionKpis.exits.toLocaleString()} exits
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Upload Excel or CSV file"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-[#ff6b6b] to-[#ffc94d] text-[#0b1e2d] hover:opacity-95 shadow-md transition-opacity cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              Upload .xlsx / .csv
            </button>

            <button
              type="button"
              onClick={() => void loadBuiltInData()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-300 dark:border-white/15 text-[#0b1e2d] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-[#4cc9f0]" />
              Use built-in data
            </button>

            <button
              type="button"
              onClick={downloadCsv}
              disabled={filteredRecords.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-300 dark:border-white/15 text-[#0b1e2d] dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-[#2ee6a8]" />
              Download filtered data (CSV)
            </button>
          </div>
        </div>

        <p className="text-xs text-slate-500 dark:text-slate-400">
          Excel uploads automatically locate the worksheet containing <code className="font-mono-tabular">Employee_ID</code> and <code className="font-mono-tabular">Attrition</code> and validate all {REQUIRED_COLUMNS.length} required columns. All processing runs locally in your browser.
        </p>
      </section>

      {/* How the numbers are calculated */}
      <section className="ocean-glass ocean-card-glow p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2 text-base font-bold text-[#0b1e2d] dark:text-white">
          <Calculator className="w-5 h-5 text-[#2ee6a8]" />
          <h2 className="font-display">How the numbers are calculated</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-[#0b1e2d]/60 p-4 space-y-1.5">
            <h3 className="font-display font-bold text-[#0b1e2d] dark:text-white">
              Core KPI Formulas
            </h3>
            <p>
              <strong>Attrition Rate (%):</strong>{' '}
              <code className="font-mono-tabular text-xs">(Employees with Attrition = "Yes" ÷ Total employees in selection) × 100</code>, rounded to 1 decimal place.
            </p>
            <p>
              <strong>Voluntary Exits (%):</strong>{' '}
              <code className="font-mono-tabular text-xs">(Exit_Type = "Voluntary" among leavers ÷ Total exits) × 100</code>.
            </p>
            <p>
              <strong>Avg Tenure of Leavers / Stayers:</strong> Mean of <code className="font-mono-tabular text-xs">Tenure_Years</code> computed separately for leavers and active stayers (2 decimal places).
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-white/60 dark:bg-[#0b1e2d]/60 p-4 space-y-1.5">
            <h3 className="font-display font-bold text-[#0b1e2d] dark:text-white">
              Story & Fairness Safeguards
            </h3>
            <p>
              <strong>Minimum Thresholds:</strong> A factor is only highlighted in the Story Desk if the gap between groups exceeds <strong>5 percentage points</strong> and each group has at least <strong>15 employees</strong>.
            </p>
            <p>
              <strong>Associative Framing:</strong> Findings describe observed patterns using <em>"is associated with"</em> rather than causal claims. Pay band and job level overlap is noted explicitly.
            </p>
            <p>
              <strong>Excluded Attributes:</strong> <code className="font-mono-tabular text-xs">Years_Since_Promotion</code> is omitted from the story (shown for reference only in Drivers), and <code className="font-mono-tabular text-xs">Gender</code> and <code className="font-mono-tabular text-xs">Age</code> are never used to judge or target anyone.
            </p>
          </div>
        </div>
      </section>

      {/* Data Dictionary */}
      <section className="ocean-glass p-5 sm:p-6">
        <h2 className="font-display text-lg font-bold text-[#0b1e2d] dark:text-white mb-3">
          Data Dictionary (21 Required Columns)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 pr-4 font-semibold">Column Name</th>
                <th className="py-2.5 px-4 font-semibold">Expected Format</th>
                <th className="py-2.5 pl-4 font-semibold">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 dark:divide-white/10">
              {DATA_DICTIONARY.map((row) => (
                <tr key={row.column} className="hover:bg-slate-100/60 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2.5 pr-4 font-mono-tabular font-semibold text-[#0284c7] dark:text-[#4cc9f0] whitespace-nowrap">
                    {row.column}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {row.format}
                  </td>
                  <td className="py-2.5 pl-4 text-slate-700 dark:text-slate-200">
                    {row.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </PageShell>
  );
}
