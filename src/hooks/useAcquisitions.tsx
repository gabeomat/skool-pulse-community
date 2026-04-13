import { useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface Acquisition {
  id: string;
  user_id: string;
  date: string;
  count: number;
  tier_price: number;
  interval: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface AcquisitionBreakdown {
  totalMembers: number;
  freeMembers: number;
  paidMembers: number;
  annualMembers: number;
  monthlyMembers: number;
  acquisitionMrr: number;
}

export function useAcquisitions() {
  const { user } = useAuth();
  const [acquisitions, setAcquisitions] = useState<Acquisition[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAcquisitions = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('acquisitions')
      .select('*')
      .eq('user_id', user.id)
      .order('date', { ascending: true });
    setAcquisitions((data as unknown as Acquisition[]) || []);
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchAcquisitions(); }, [fetchAcquisitions]);

  const addAcquisition = async (entry: {
    date: string;
    count: number;
    tier_price: number;
    interval: string;
    note?: string;
  }) => {
    if (!user) return;
    const { error } = await supabase.from('acquisitions').insert({
      ...entry,
      note: entry.note || '',
      user_id: user.id,
    });
    if (!error) await fetchAcquisitions();
    return { error };
  };

  const deleteAcquisition = async (id: string) => {
    if (!user) return;
    const { error } = await supabase.from('acquisitions').delete().eq('id', id);
    if (!error) await fetchAcquisitions();
    return { error };
  };

  const breakdown = useMemo((): AcquisitionBreakdown => {
    let freeMembers = 0;
    let annualMembers = 0;
    let monthlyMembers = 0;
    let acquisitionMrr = 0;

    for (const a of acquisitions) {
      const price = Number(a.tier_price);
      const count = a.count;

      if (a.interval === 'free') {
        freeMembers += count;
      } else if (a.interval === 'year') {
        annualMembers += count;
        acquisitionMrr += (price / 12) * count;
      } else {
        monthlyMembers += count;
        acquisitionMrr += price * count;
      }
    }

    return {
      totalMembers: freeMembers + annualMembers + monthlyMembers,
      freeMembers,
      paidMembers: annualMembers + monthlyMembers,
      annualMembers,
      monthlyMembers,
      acquisitionMrr: Math.round(acquisitionMrr * 100) / 100,
    };
  }, [acquisitions]);

  return {
    acquisitions,
    loading,
    addAcquisition,
    deleteAcquisition,
    breakdown,
    refetch: fetchAcquisitions,
  };
}
