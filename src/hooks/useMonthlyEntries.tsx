import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MonthlyEntry {
  id: string;
  user_id: string;
  month: string;
  new_mrr: number;
  churn_revenue: number;
  created_at: string;
  updated_at: string;
}

export function useMonthlyEntries() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<MonthlyEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('monthly_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('month', { ascending: true });
    setEntries((data as unknown as MonthlyEntry[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const upsertEntry = async (entry: { month: string; new_mrr: number; churn_revenue: number }) => {
    if (!user) return;
    const existing = entries.find(e => e.month === entry.month);
    if (existing) {
      const { error } = await supabase
        .from('monthly_entries')
        .update({ new_mrr: entry.new_mrr, churn_revenue: entry.churn_revenue })
        .eq('id', existing.id);
      if (!error) await fetchEntries();
      return { error };
    } else {
      const { error } = await supabase
        .from('monthly_entries')
        .insert({ ...entry, user_id: user.id });
      if (!error) await fetchEntries();
      return { error };
    }
  };

  const getEntryByMonth = (month: string) => entries.find(e => e.month === month);

  const getLatestChurnPct = () => {
    if (entries.length === 0) return null;
    const latest = entries[entries.length - 1];
    const mrr = Number(latest.new_mrr);
    const churn = Number(latest.churn_revenue);
    if (mrr === 0 && churn === 0) return 0;
    if (mrr + churn === 0) return 0;
    return churn > 0 ? ((churn / (mrr + churn)) * 100) : 0;
  };

  return { entries, loading, upsertEntry, getEntryByMonth, getLatestChurnPct, refetch: fetchEntries };
}
