import { create } from 'zustand';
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
  setNormalizationResult: (result: NormalizationResult, fileName?: string) => void;
  clearInventory: () => void;
  setSales: (sales: NormalizedSale[]) => void;
  clearSales: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  validProducts: [],
  issues: [],
  summary: null,
  sourceFileName: null,
  sales: [],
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
  setSales: (sales) => set({ sales }),
  clearSales: () => set({ sales: [] }),
}));
