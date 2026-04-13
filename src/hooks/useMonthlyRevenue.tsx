import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MonthlyRevenue {
  id: string;
  user_id: string;
  month: string;
  new_mrr: number;
  churn_revenue: number;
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

  const upsertMonthlyRevenue = async (month: string, new_mrr: number, churn_revenue: number) => {
    if (!user) return;
    const { error } = await supabase
      .from('monthly_revenue')
      .upsert(
        { user_id: user.id, month, new_mrr, churn_revenue },
        { onConflict: 'user_id,month' }
      );
    if (!error) await fetchRecords();
    return { error };
  };

  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const currentRecord = records.find(r => r.month === currentMonth);

  return { records, loading, upsertMonthlyRevenue, currentRecord, refetch: fetchRecords };
}
