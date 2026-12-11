import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { DriverKey, EmployeeRecord, FilterState, KpiMetrics, StoryData } from '../types/hr';
import {
  applyFilters,
  computeKpis,
  generateStory,
  getFilterOptions,
  hasActiveFilters,
} from '../utils/analytics';
import { exportFilteredCsv, parseCsvString, parseUploadedFile } from '../utils/dataParser';
import { exportStoryPdf } from '../utils/pdfExport';

const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  overtime: 'All',
};

interface HrDataContextValue {
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  records: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  filters: FilterState;
  filterOptions: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    overtimes: string[];
  };
  isFiltered: boolean;
  setFilter: (key: keyof FilterState, value: string) => void;
  toggleChartFilter: (key: 'department' | 'location' | 'jobLevel', value: string) => void;
  resetFilters: () => void;
  deptOrLocMode: 'department' | 'location';
  setDeptOrLocMode: (mode: 'department' | 'location') => void;
  activeDriver: DriverKey;
  setActiveDriver: (driver: DriverKey) => void;
  companyKpis: KpiMetrics;
  selectionKpis: KpiMetrics;
  story: StoryData;
  isLoading: boolean;
  errorMsg: string | null;
  clearError: () => void;
  dataSourceLabel: string;
  uploadFile: (file: File) => Promise<boolean>;
  loadBuiltInData: () => Promise<void>;
  downloadCsv: () => void;
  downloadPdf: () => Promise<void>;
  isExportingPdf: boolean;
}

const HrDataContext = createContext<HrDataContextValue | null>(null);

export function HrDataProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [dataSourceLabel, setDataSourceLabel] = useState<string>('public/hr_data.csv');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [deptOrLocMode, setDeptOrLocMode] = useState<'department' | 'location'>('department');
  const [activeDriver, setActiveDriver] = useState<DriverKey>('overtime');
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const loadBuiltInData = useCallback(async () => {
    setIsLoading(true);
    setErrorMsg(null);
    try {
      const response = await fetch('./hr_data.csv', { cache: 'no-store' });
      if (!response.ok) {
        throw new Error(`Could not load built-in hr_data.csv (status ${response.status}).`);
      }
      const text = await response.text();
      const result = parseCsvString(text, 'hr_data.csv');
      if (!result.ok) {
        setErrorMsg(result.error ?? 'Failed to validate built-in hr_data.csv.');
        setRecords([]);
      } else {
        setRecords(result.records);
        setDataSourceLabel('public/hr_data.csv');
        setFilters(DEFAULT_FILTERS);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to fetch built-in hr_data.csv.'
      );
      setRecords([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBuiltInData();
  }, [loadBuiltInData]);

  const uploadFile = useCallback(async (file: File): Promise<boolean> => {
    setErrorMsg(null);
    const result = await parseUploadedFile(file);
    if (!result.ok) {
      setErrorMsg(result.error ?? 'Could not parse uploaded file.');
      return false;
    }
    setRecords(result.records);
    setDataSourceLabel(result.sourceName ?? file.name);
    setFilters(DEFAULT_FILTERS);
    return true;
  }, []);

  const setFilter = useCallback((key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleChartFilter = useCallback(
    (key: 'department' | 'location' | 'jobLevel', value: string) => {
      setFilters((prev) => ({
        ...prev,
        [key]: prev[key] === value ? 'All' : value,
      }));
    },
    []
  );

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);
  const filteredRecords = useMemo(() => applyFilters(records, filters), [records, filters]);
  const isFiltered = useMemo(() => hasActiveFilters(filters), [filters]);
  const companyKpis = useMemo(() => computeKpis(records), [records]);
  const selectionKpis = useMemo(() => computeKpis(filteredRecords), [filteredRecords]);
  const story = useMemo(() => generateStory(filteredRecords), [filteredRecords]);

  const downloadCsv = useCallback(() => {
    if (filteredRecords.length === 0) return;
    exportFilteredCsv(filteredRecords);
  }, [filteredRecords]);

  const downloadPdf = useCallback(async () => {
    if (filteredRecords.length === 0 || isExportingPdf) return;
    setIsExportingPdf(true);
    try {
      await exportStoryPdf(filteredRecords, filters, deptOrLocMode, activeDriver);
    } finally {
      setIsExportingPdf(false);
    }
  }, [filteredRecords, filters, deptOrLocMode, activeDriver, isExportingPdf]);

  const value: HrDataContextValue = {
    theme,
    toggleTheme,
    records,
    filteredRecords,
    filters,
    filterOptions,
    isFiltered,
    setFilter,
    toggleChartFilter,
    resetFilters,
    deptOrLocMode,
    setDeptOrLocMode,
    activeDriver,
    setActiveDriver,
    companyKpis,
    selectionKpis,
    story,
    isLoading,
    errorMsg,
    clearError: () => setErrorMsg(null),
    dataSourceLabel,
    uploadFile,
    loadBuiltInData,
    downloadCsv,
    downloadPdf,
    isExportingPdf,
  };

  return <HrDataContext.Provider value={value}>{children}</HrDataContext.Provider>;
}

export function useHrData(): HrDataContextValue {
  const ctx = useContext(HrDataContext);
  if (!ctx) {
    throw new Error('useHrData must be used inside HrDataProvider');
  }
  return ctx;
}
