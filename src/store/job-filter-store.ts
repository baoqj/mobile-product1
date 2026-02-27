import { create } from 'zustand';
import type { JobFilters } from '@/src/types/job-filters';

export interface JobFilterStore {
  filters: JobFilters;
  /** Read current filters (for non-hook usage) */
  getFilters: () => JobFilters;
  /** Replace filters, e.g. when applying from the UI */
  setFilters: (filters: JobFilters) => void;
  /** Reset to initial/default filter values */
  resetFilters: () => void;
}

const DEFAULT_FILTERS: JobFilters = {
  jobTypes: [],
  contractTypes: [],
  workLocationTypes: [],
  salaryAmount: undefined,
  salaryPeriod: 'year',
  languages: [],
  otherPreferences: [],
  dailyNotification: false,
};

export const useJobFilterStore = create<JobFilterStore>((set, get) => ({
  filters: DEFAULT_FILTERS,
  getFilters: () => get().filters,
  setFilters: (filters) => set({ filters }),
  resetFilters: () => set({ filters: DEFAULT_FILTERS }),
}));

