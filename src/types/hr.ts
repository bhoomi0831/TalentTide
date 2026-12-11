export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Gender',
  'Age',
  'Tenure_Years',
  'Annual_CTC_Lakh',
  'Work_Mode',
  'Commute_Minutes',
  'Overtime',
  'Job_Satisfaction',
  'Work_Life_Balance',
  'Manager_Rating',
  'Performance_Rating',
  'Years_Since_Promotion',
  'Training_Hours',
  'Attrition',
  'Exit_Date',
  'Exit_Type',
  'Exit_Reason',
] as const;

export type RequiredColumn = (typeof REQUIRED_COLUMNS)[number];

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number;
  Tenure_Years: number;
  Annual_CTC_Lakh: number;
  Work_Mode: string;
  Commute_Minutes: number;
  Overtime: 'Yes' | 'No' | string;
  Job_Satisfaction: number;
  Work_Life_Balance: number;
  Manager_Rating: number;
  Performance_Rating: number;
  Years_Since_Promotion: number;
  Training_Hours: number;
  Attrition: 'Yes' | 'No' | string;
  Exit_Date: string;
  Exit_Type: 'Voluntary' | 'Involuntary' | string;
  Exit_Reason: string;
  // Derived helpers
  isAttrition: boolean;
  isVoluntary: boolean;
  isInvoluntary: boolean;
  isOvertime: boolean;
  exitMonthKey: string | null;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  overtime: string;
}

export type DriverKey =
  | 'overtime'
  | 'payBand'
  | 'managerRating'
  | 'jobSatisfaction'
  | 'workLifeBalance'
  | 'tenure'
  | 'yearsSincePromotion'
  | 'performanceRating'
  | 'workMode'
  | 'commute';

export interface KpiMetrics {
  headcount: number;
  exits: number;
  attritionRate: number;
  avgLeaverTenure: number;
  avgStayerTenure: number;
  voluntaryExits: number;
  voluntaryShare: number;
}

export interface GroupStat {
  key: string;
  label: string;
  count: number;
  exits: number;
  rate: number;
  voluntaryExits: number;
}

export interface ReasonStat {
  reason: string;
  count: number;
  share: number;
}

export interface ReasonDrilldown {
  reason: string;
  count: number;
  share: number;
  topDepartments: { label: string; count: number }[];
  topJobLevels: { label: string; count: number }[];
  strongPerformerCount: number;
  strongPerformerShare: number;
}

export interface MonthlyExitPoint {
  monthKey: string;
  label: string;
  voluntary: number;
  involuntary: number;
  total: number;
}

export interface StrongPerformerStats {
  count: number;
  exits: number;
  attritionRate: number;
  voluntaryExits: number;
  voluntaryShare: number;
  topReasons: { reason: string; count: number; share: number }[];
}

export interface ActionRecommendation {
  id: string;
  category: string;
  title: string;
  description: string;
  successMeasure: string;
}

export interface StoryData {
  headline: string;
  context: string;
  isSmallGroup: boolean;
  insights: string[];
  strongPerformerLine: string;
  actions: ActionRecommendation[];
  footnote: string;
}
