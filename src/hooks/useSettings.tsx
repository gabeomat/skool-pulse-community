import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface MembershipTier {
  label: string;
  price: number;
}

export interface UserSettings {
  community_name: string;
  mrr_goal: number;
  community_context: string;
  membership_tiers: MembershipTier[];
}

export function useSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>({
    community_name: '',
    mrr_goal: 5000,
    community_context: '',
    membership_tiers: [
      { label: 'Basic', price: 27 },
      { label: 'Pro', price: 47 },
    ],
  });
  const [loading, setLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from('user_settings')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (data) {
      setSettings({
        community_name: data.community_name,
        mrr_goal: Number(data.mrr_goal),
        community_context: data.community_context ?? '',
        membership_tiers: (data.membership_tiers as unknown as MembershipTier[]) || [],
      });
    } else {
      await supabase.from('user_settings').insert({ user_id: user.id });
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const updateSettings = async (updates: Partial<UserSettings>) => {
    if (!user) return;
    const merged = { ...settings, ...updates };
    await supabase.from('user_settings').update({
      community_name: merged.community_name,
      mrr_goal: merged.mrr_goal,
      community_context: merged.community_context,
      membership_tiers: merged.membership_tiers as any,
    }).eq('user_id', user.id);
    setSettings(merged);
  };

  return { settings, loading, updateSettings, refetch: fetchSettings };
}
