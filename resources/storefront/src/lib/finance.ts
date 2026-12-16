/**
 * Installment calculation — amortization on a declining balance.
 * Matches the design figures: 280,000 over 60 months at 4.5% ≈ 5,220 SAR/month.
 */
export const DEFAULT_ANNUAL_RATE = 4.5;
export const TERMS = [24, 36, 48, 60, 72, 84] as const;
export const DEFAULT_TERM = 60;
export const DEFAULT_DOWN_PCT = 20;

export interface FinanceEstimate {
  price: number;
  downPayment: number;
  financed: number;
  monthly: number;
  totalInstallments: number;
  profit: number;
  totalWithDown: number;
  termMonths: number;
}

export function estimateFinance(
  price: number,
  downPayment: number,
  termMonths: number,
  annualRate = DEFAULT_ANNUAL_RATE,
): FinanceEstimate {
  const financed = Math.max(0, price - downPayment);
  const r = annualRate / 100 / 12;
  const monthly = financed === 0 ? 0 : r === 0 ? financed / termMonths : (financed * r) / (1 - Math.pow(1 + r, -termMonths));
  const totalInstallments = monthly * termMonths;
  return {
    price,
    downPayment,
    financed,
    monthly: Math.round(monthly),
    totalInstallments: Math.round(totalInstallments),
    profit: Math.round(totalInstallments - financed),
    totalWithDown: Math.round(totalInstallments + downPayment),
    termMonths,
  };
}
