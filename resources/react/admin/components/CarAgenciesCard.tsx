import React, { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { apiClient } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { Card } from '../../shared/components/ui/Card';
import { Button } from '../../shared/components/ui/Button';
import { Input } from '../../shared/components/ui/Input';
import { SearchableSelect } from '../../shared/components/crm/SearchableSelect';

interface AgencyRow {
    agencyId: string;
    quantity: string;
}

const AGENCIES_KEY = ['admin', 'agencies'];
const EMPTY_ROW: AgencyRow = { agencyId: '', quantity: '1' };

/**
 * Agency links of the car being edited. Belongs to the optional Agency module:
 * the card stays hidden when the module is disabled or the employee lacks the permission.
 */
export const useCarAgencies = (carId?: string) => {
    const { t } = useTranslation('admin');
    const { can } = useAuth();
    const queryClient = useQueryClient();
    const allowed = can('manage-agencies');
    const [enabled, setEnabled] = useState(false);
    const [rows, setRows] = useState<AgencyRow[]>([EMPTY_ROW]);

    const agenciesQuery = useQuery({
        queryKey: [...AGENCIES_KEY, 'list'],
        enabled: allowed,
        queryFn: async (): Promise<Array<{ id: number; name: string }>> =>
            (await apiClient.get('/agencies', { params: { all: 1 } })).data.data,
    });

    const linksQuery = useQuery({
        queryKey: [...AGENCIES_KEY, 'car', carId],
        enabled: allowed && Boolean(carId),
        gcTime: 0, // always start from the server state, never from an old visit
        queryFn: async (): Promise<Array<{ id: number; quantity: number }>> =>
            (await apiClient.get(`/cars/${carId}/agencies`)).data.data.agencies,
    });

    useEffect(() => {
        if (!linksQuery.data) return;
        setEnabled(linksQuery.data.length > 0);
        setRows(
            linksQuery.data.length > 0
                ? linksQuery.data.map((link) => ({ agencyId: String(link.id), quantity: String(link.quantity) }))
                : [EMPTY_ROW]
        );
    }, [linksQuery.data]);

    const error: any = agenciesQuery.error ?? linksQuery.error;
    const ready = allowed && agenciesQuery.isSuccess && (!carId || linksQuery.isSuccess);

    const validate = (): string | null => {
        if (!ready || !enabled) return null;
        if (rows.some((row) => !row.agencyId)) return t('car_form.agency_required');
        if (new Set(rows.map((row) => row.agencyId)).size !== rows.length) return t('car_form.agency_duplicate');
        const validQuantity = (value: string) => /^\d+$/.test(value) && Number(value) >= 1 && Number(value) <= 100000;
        return rows.every((row) => validQuantity(row.quantity)) ? null : t('car_form.agency_quantity_invalid');
    };

    const save = async (savedCarId: string): Promise<void> => {
        // Never overwrite links that could not be loaded
        if (!ready) return;
        await apiClient.put(`/cars/${savedCarId}/agencies`, {
            agencies: enabled ? rows.map((row) => ({ id: Number(row.agencyId), quantity: Number(row.quantity) })) : [],
        });
        queryClient.invalidateQueries({ queryKey: AGENCIES_KEY });
    };

    const createAgency = async (index: number, name: string): Promise<void> => {
        const res = await apiClient.post('/agencies', { name });
        await agenciesQuery.refetch();
        updateRow(index, { agencyId: String(res.data.data.id) });
    };

    const updateRow = (index: number, changes: Partial<AgencyRow>) =>
        setRows((prev) => prev.map((row, i) => (i === index ? { ...row, ...changes } : row)));

    return {
        ready,
        failed: allowed && Boolean(error) && ![403, 404].includes(error?.response?.status),
        agencies: agenciesQuery.data ?? [],
        enabled,
        setEnabled,
        rows,
        updateRow,
        addRow: () => setRows((prev) => [...prev, EMPTY_ROW]),
        removeRow: (index: number) => setRows((prev) => prev.filter((_, i) => i !== index)),
        createAgency,
        validate,
        save,
    };
};

export const CarAgenciesCard: React.FC<{ state: ReturnType<typeof useCarAgencies> }> = ({ state }) => {
    const { t } = useTranslation('admin');

    if (state.failed) {
        return (
            <Card title={t('car_form.card_agencies')}>
                <p className="text-xs text-[var(--status-danger)]">{t('car_form.agencies_load_error')}</p>
            </Card>
        );
    }

    if (!state.ready) return null;

    return (
        <Card title={t('car_form.card_agencies')}>
            <label className="flex items-center gap-3 p-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] cursor-pointer hover:bg-[var(--surface-secondary)]/50 transition-colors">
                <input
                    type="checkbox"
                    checked={state.enabled}
                    onChange={(e) => state.setEnabled(e.target.checked)}
                    className="h-4 w-4 rounded-[var(--radius-sm)] text-[var(--tenant-primary)] focus:ring-[var(--tenant-primary)]"
                />
                <div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{t('car_form.has_agency')}</p>
                    <p className="text-[11px] text-[var(--text-muted)]">{t('car_form.has_agency_hint')}</p>
                </div>
            </label>

            {state.enabled && (
                <div className="mt-4 space-y-3">
                    {state.rows.map((row, index) => (
                        <div key={index} className="flex items-end gap-3">
                            <SearchableSelect
                                className="flex-1 min-w-0"
                                label={t('car_form.agency')}
                                placeholder={t('car_form.agency_ph')}
                                options={state.agencies
                                    .filter((agency) => String(agency.id) === row.agencyId || !state.rows.some((r) => r.agencyId === String(agency.id)))
                                    .map((agency) => ({ value: String(agency.id), label: agency.name }))}
                                value={row.agencyId}
                                onChange={(agencyId) => state.updateRow(index, { agencyId })}
                                onQuickCreate={(name) => state.createAgency(index, name)}
                                quickCreateLabel={t('car_form.new_agency')}
                            />
                            <div className="w-28 shrink-0">
                                <Input
                                    id={`agency-quantity-${index}`}
                                    label={t('car_form.agency_quantity')}
                                    type="number"
                                    min={1}
                                    max={100000}
                                    value={row.quantity}
                                    onChange={(e) => state.updateRow(index, { quantity: e.target.value })}
                                />
                            </div>
                            {state.rows.length > 1 && (
                                <button
                                    type="button"
                                    onClick={() => state.removeRow(index)}
                                    title={t('car_form.remove_agency')}
                                    aria-label={t('car_form.remove_agency')}
                                    className="p-2.5 shrink-0 text-[var(--text-muted)] hover:text-[var(--status-danger)]"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={state.addRow}>
                        <Plus className="h-3.5 w-3.5 me-1" />
                        {t('car_form.add_agency')}
                    </Button>
                </div>
            )}
        </Card>
    );
};
