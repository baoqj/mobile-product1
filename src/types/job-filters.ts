export type JobType =
  | 'full_time'
  | 'part_time'
  | 'consultant'
  | 'on_call'
  | 'seasonal'
  | 'freelance'
  | 'internship'
  | 'self_employed';

export type ContractType = 'permanent' | 'contract';

export type WorkLocationType = 'hybrid' | 'remote' | 'on_site';

export type SalaryPeriod = 'year' | 'month' | 'week' | 'hour';

export interface JobFilters {
  /** Multi-select: type of position */
  jobTypes: JobType[];
  /** Multi-select: contract type */
  contractTypes: ContractType[];
  /** Multi-select: work location type */
  workLocationTypes: WorkLocationType[];
  /** Optional salary amount in the selected period */
  salaryAmount?: number;
  /** Salary period for the amount */
  salaryPeriod: SalaryPeriod;
  /** Selected languages (labels, can include custom ones) */
  languages: string[];
  /** Other preferences (labels, can include custom ones) */
  otherPreferences: string[];
  /** Whether to receive a daily notification based on filters */
  dailyNotification: boolean;
}

