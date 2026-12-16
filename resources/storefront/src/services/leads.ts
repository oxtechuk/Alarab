import { mockDelay, USE_MOCK } from './http';
import { SitekitApi } from '@/sitekit-sdk/client';
import { toContactSubject, toPeriodMonths } from '@/sitekit-sdk/mappers';
import type { ContactPayload, CustomRequestPayload, FinanceLeadPayload, LeadContact, LeadResponse } from '@/types';

/**
 * Every form on the site → Laravel → CRM (admin: Leads + Bookings):
 *   registerInterest     POST /calculator/lead (is_submitted=false)  step 1: the lead exists even if the visitor stops here
 *   submitFinanceLead    POST /calculator/lead (is_submitted=true)   lead + booking with car, salary, down payment, term, installment
 *   submitCustomRequest  catalog car → POST /calculator/lead; car not in the catalog → POST /contact (subject car_import)
 *   submitContact        POST /contact
 * The backend merges step 1 and the final request of the same phone into one booking (24 h window).
 */

/* ---------- Marketing attribution (UTM / click ids), kept for the visit ---------- */
const ATTRIBUTION_KEY = 'alaraba.attribution';
const CLICK_IDS = ['gclid', 'fbclid', 'ttclid', 'sccid', 'msclkid'];

type Attribution = Partial<Record<'utm_source' | 'utm_medium' | 'utm_campaign' | 'utm_content' | 'utm_term' | 'click_id' | 'referrer', string>>;

function captureAttribution(): Attribution {
  try {
    const stored = JSON.parse(sessionStorage.getItem(ATTRIBUTION_KEY) ?? 'null') as Attribution | null;
    const params = new URLSearchParams(window.location.search);
    const fresh: Attribution = {};
    (['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'] as const).forEach((k) => {
      const v = params.get(k);
      if (v) fresh[k] = v;
    });
    const click = CLICK_IDS.map((k) => params.get(k)).find(Boolean);
    if (click) fresh.click_id = click;
    if (stored && Object.keys(fresh).length === 0) return stored;

    const referrer = document.referrer && !document.referrer.startsWith(window.location.origin) ? document.referrer : undefined;
    const value = { ...fresh, ...(referrer ? { referrer: referrer.slice(0, 1000) } : {}) };
    sessionStorage.setItem(ATTRIBUTION_KEY, JSON.stringify(value));
    return value;
  } catch {
    return {};
  }
}
// Capture on first load, before client-side navigation drops the query string.
const attribution = captureAttribution();

/* ---------- Helpers ---------- */
const yesNo = (v: boolean) => (v ? 'نعم' : 'لا');

const toResponse = (data: unknown): LeadResponse => {
  const d = (data ?? {}) as { lead_id?: number | string; id?: number | string };
  return { id: String(d.lead_id ?? d.id ?? ''), status: 'received' };
};

async function demo(label: string, payload: unknown): Promise<LeadResponse> {
  console.info('[mock lead]', label, payload);
  return mockDelay({ id: `DEMO-${Date.now().toString(36).toUpperCase()}`, status: 'received' as const }, 600);
}

/* ---------- Forms ---------- */
export async function registerInterest(p: LeadContact & { source: 'finance_calculator' | 'custom_request' }): Promise<LeadResponse> {
  if (USE_MOCK) return demo('interest', p);
  const data = await SitekitApi.calculatorLead({
    car_ids: [],
    name: p.full_name.trim(),
    phone: p.phone,
    city: p.city.trim(),
    salary: 0,
    monthly_obligations: 0,
    is_submitted: false,
    notes: p.source === 'custom_request' ? 'طلب مخصص — بيانات التواصل (الخطوة 1)' : 'حاسبة التمويل — بيانات التواصل (الخطوة 1)',
    ...attribution,
  } as Parameters<typeof SitekitApi.calculatorLead>[0]);
  return toResponse(data);
}

export interface FinanceLeadExtras {
  /** Reference bank used for the estimate (admin → Calculator → Banks) */
  bankId?: number | null;
  /** Color name as shown to the visitor */
  colorName?: string;
}

export async function submitFinanceLead(p: FinanceLeadPayload, extras: FinanceLeadExtras = {}): Promise<LeadResponse> {
  if (USE_MOCK) return demo('finance', p);
  const data = await SitekitApi.calculatorLead({
    car_ids: [p.car_id],
    name: p.full_name,
    phone: p.phone,
    city: p.city,
    salary: p.monthly_salary,
    monthly_obligations: p.monthly_obligations,
    down_payment: p.down_payment,
    period_months: toPeriodMonths(p.term_months),
    monthly_installment: p.estimated_monthly,
    preferred_color: extras.colorName || p.color || undefined,
    is_submitted: true,
    has_personal_loan: p.has_personal_loan,
    has_mortgage_loan: p.has_mortgage,
    preferred_bank_id: extras.bankId ?? undefined,
    ...attribution,
  } as Parameters<typeof SitekitApi.calculatorLead>[0]);
  return toResponse(data);
}

export async function submitCustomRequest(p: CustomRequestPayload): Promise<LeadResponse> {
  if (USE_MOCK) return demo('custom-request', p);

  if (p.car_mode === 'catalog' && p.car_id) {
    const data = await SitekitApi.calculatorLead({
      car_ids: [p.car_id],
      name: p.full_name,
      phone: p.phone,
      city: p.city,
      salary: p.monthly_salary,
      monthly_obligations: p.monthly_obligations,
      is_submitted: true,
      has_personal_loan: p.has_personal_loan,
      has_mortgage_loan: p.has_mortgage,
      notes: `طلب مخصص: ${p.car_name ?? ''}`.slice(0, 500),
      ...attribution,
    } as Parameters<typeof SitekitApi.calculatorLead>[0]);
    return toResponse(data);
  }

  // A car that is not in the catalog: the request goes to the CRM as an import request with all details.
  const message = [
    `طلب سيارة غير موجودة في المعرض: ${p.car_name ?? ''}`,
    `المدينة: ${p.city}`,
    `الراتب الشهري: ${p.monthly_salary}`,
    `الالتزامات الشهرية: ${p.monthly_obligations}`,
    `قرض شخصي: ${yesNo(p.has_personal_loan)}`,
    `تمويل عقاري: ${yesNo(p.has_mortgage)}`,
  ].join('\n');
  const data = await SitekitApi.contact({ name: p.full_name, phone: p.phone, subject: 'car_import', message, ...attribution } as Parameters<
    typeof SitekitApi.contact
  >[0]);
  return toResponse(data);
}

export async function submitContact(p: ContactPayload): Promise<LeadResponse> {
  if (USE_MOCK) return demo('contact', p);
  const data = await SitekitApi.contact({
    name: p.full_name,
    phone: p.phone,
    email: p.email,
    subject: toContactSubject(p.subject),
    message: p.message,
    ...attribution,
  } as Parameters<typeof SitekitApi.contact>[0]);
  return toResponse(data);
}
