import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

export type DailyEntry = Tables<'daily_entries'>;

export function useDailyEntries() {
  const { user } = useAuth();
  const [entries, setEntries] = useState<DailyEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchEntries = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('daily_entries')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: true });
    setEntries(data || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  const upsertEntry = async (entry: Partial<DailyEntry> & { date: string }) => {
    if (!user) return;
    const existing = entries.find(e => e.date === entry.date);
    if (existing) {
      const { error } = await supabase.from('daily_entries').update(entry).eq('id', existing.id);
      if (!error) await fetchEntries();
      return { error };
    } else {
      const { error } = await supabase.from('daily_entries').insert({ ...entry, user_id: user.id });
      if (!error) await fetchEntries();
      return { error };
    }
  };

  const getEntryByDate = (date: string) => entries.find(e => e.date === date);
  const getLatestEntry = () => entries.length > 0 ? entries[entries.length - 1] : null;
  const getPreviousEntry = (date: string) => {
    const idx = entries.findIndex(e => e.date === date);
    if (idx > 0) return entries[idx - 1];
    if (idx === -1 && entries.length > 0) return entries[entries.length - 1];
    return null;
  };

  return { entries, loading, upsertEntry, getEntryByDate, getLatestEntry, getPreviousEntry, refetch: fetchEntries };
}
