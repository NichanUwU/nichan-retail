import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type {
  NormalizationResult,
  NormalizedProduct,
  NormalizedSale,
  ValidationIssue,
} from '@nichan-retail/shared-types';

interface AppState {
  validProducts: NormalizedProduct[];
  issues: ValidationIssue[];
  summary: NormalizationResult['summary'] | null;
  sourceFileName: string | null;
  sales: NormalizedSale[];
  salesFileName: string | null;
  setNormalizationResult: (result: NormalizationResult, fileName?: string) => void;
  clearInventory: () => void;
  setSales: (sales: NormalizedSale[], fileName?: string) => void;
  clearSales: () => void;
  clearAllData: () => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      validProducts: [],
      issues: [],
      summary: null,
      sourceFileName: null,
      sales: [],
      salesFileName: null,
      setNormalizationResult: (result, fileName) =>
        set({
          validProducts: result.validProducts,
          issues: result.issues,
          summary: result.summary,
          sourceFileName: fileName ?? null,
        }),
      clearInventory: () =>
        set({
          validProducts: [],
          issues: [],
          summary: null,
          sourceFileName: null,
        }),
      setSales: (sales, fileName) =>
        set({
          sales,
          salesFileName: fileName ?? null,
        }),
      clearSales: () => set({ sales: [], salesFileName: null }),
      clearAllData: () =>
        set({
          validProducts: [],
          issues: [],
          summary: null,
          sourceFileName: null,
          sales: [],
          salesFileName: null,
        }),
    }),
    {
      name: 'nichan-retail-storage',
    },
  ),
);
