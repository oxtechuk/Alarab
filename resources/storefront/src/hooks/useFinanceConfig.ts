import { useAsync } from './useAsync';
import { getFinanceConfig, type FinanceConfig } from '@/services/finance';
import { DEFAULT_ANNUAL_RATE } from '@/lib/finance';

/** Reference bank and annual rate from the admin; the default rate until they load */
export function useFinanceConfig(): FinanceConfig & { ready: boolean } {
  const { data } = useAsync(getFinanceConfig, []);
  return { bankId: data?.bankId ?? null, bankName: data?.bankName ?? '', annualRate: data?.annualRate ?? DEFAULT_ANNUAL_RATE, ready: !!data };
}
