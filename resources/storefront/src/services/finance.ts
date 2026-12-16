import { cached, mockDelay, USE_MOCK } from './http';
import { sitekitHttp } from '@/sitekit-sdk/client';
import type { SkEnvelope } from '@/sitekit-sdk/types';
import { DEFAULT_ANNUAL_RATE } from '@/lib/finance';
import { toPeriodMonths } from '@/sitekit-sdk/mappers';

/**
 * Real installment figures:
 *   GET  /calculator/banks      → banks and annual rates (admin → Calculator → Banks)
 *   POST /calculator/calculate  → the server's figure for a car (same formula as lib/finance.ts)
 *
 * The page estimates instantly in the browser with the reference bank's rate, and the
 * server's figure is used when the request is sent.
 */

export interface FinanceConfig {
  /** Reference bank = first active bank in the admin's order (the server uses the same default) */
  bankId: number | null;
  bankName: string;
  annualRate: number;
}

interface SkBank {
  id: number;
  name: string;
  annual_rate: number | string;
}

export interface ServerEstimate {
  monthly: number;
  downPayment: number;
  financed: number;
  totalInstallments: number;
  annualRate: number;
}

const FALLBACK: FinanceConfig = { bankId: null, bankName: '', annualRate: DEFAULT_ANNUAL_RATE };

export async function getFinanceConfig(): Promise<FinanceConfig> {
  if (USE_MOCK) return mockDelay(FALLBACK, 0);
  return cached('calculator:banks', async () => {
    try {
      const { data } = await sitekitHttp.get<SkEnvelope<SkBank[]>>('/calculator/banks');
      const bank = data.data?.[0];
      return bank ? { bankId: bank.id, bankName: bank.name, annualRate: Number(bank.annual_rate) } : FALLBACK;
    } catch {
      return FALLBACK;
    }
  });
}

/** The server's installment for a car; null when it cannot be reached (the browser estimate is kept). */
export async function calculateOnServer(carId: number, downPct: number, termMonths: number, bankId: number | null): Promise<ServerEstimate | null> {
  if (USE_MOCK) return null;
  try {
    const { data } = await sitekitHttp.post<
      SkEnvelope<{ monthly_payment: number; down_payment_amount: number; loan_amount: number; total_payment: number; annual_rate: number }>
    >('/calculator/calculate', {
      car_id: carId,
      down_payment_percentage: downPct,
      period_months: toPeriodMonths(termMonths),
      bank_id: bankId ?? undefined,
    });
    const r = data.data;
    return {
      monthly: Math.round(r.monthly_payment),
      downPayment: Math.round(r.down_payment_amount),
      financed: Math.round(r.loan_amount),
      totalInstallments: Math.round(r.total_payment),
      annualRate: Number(r.annual_rate),
    };
  } catch {
    return null;
  }
}
