import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MonthlyRevenue {
  id: string;
  user_id: string;
  month: string;
  new_mrr: number;
  churn_revenue: number;
  churn_percent: number;
  created_at: string;
  updated_at: string;
}

export function useMonthlyRevenue() {
  const { user } = useAuth();
  const [records, setRecords] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRecords = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('monthly_revenue')
      .select('*')
      .eq('user_id', user.id)
      .order('month', { ascending: false });
    setRecords((data as unknown as MonthlyRevenue[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const upsertMonthlyRevenue = async (month: string, fields: { new_mrr?: number; churn_revenue?: number; churn_percent?: number }) => {
    if (!user) return;
    const existing = records.find(r => r.month === month);
    const merged = {
      new_mrr: fields.new_mrr ?? (existing ? Number(existing.new_mrr) : 0),
      churn_revenue: fields.churn_revenue ?? (existing ? Number(existing.churn_revenue) : 0),
      churn_percent: fields.churn_percent ?? (existing ? Number(existing.churn_percent) : 0),
    };
    const { error } = await supabase
      .from('monthly_revenue')
      .upsert(
        { user_id: user.id, month, ...merged },
        { onConflict: 'user_id,month' }
      );
    if (!error) await fetchRecords();
    return { error };
  };

  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const currentRecord = records.find(r => r.month === currentMonth);

  return { records, loading, upsertMonthlyRevenue, currentRecord, refetch: fetchRecords };
}
