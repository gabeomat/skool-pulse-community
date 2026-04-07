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
  membership_tiers: MembershipTier[];
}

export function useSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>({
    community_name: '',
    mrr_goal: 5000,
    membership_tiers: [{ label: 'Basic', price: 27 }, { label: 'Pro', price: 47 }],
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
        membership_tiers: data.membership_tiers as unknown as MembershipTier[],
      });
    } else {
      await supabase.from('user_settings').insert({ user_id: user.id });
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const updateSettings = async (updates: Partial<UserSettings>) => {
    if (!user) return;
    const dbUpdates: Record<string, unknown> = {};
    if (updates.community_name !== undefined) dbUpdates.community_name = updates.community_name;
    if (updates.mrr_goal !== undefined) dbUpdates.mrr_goal = updates.mrr_goal;
    if (updates.membership_tiers !== undefined) dbUpdates.membership_tiers = JSON.parse(JSON.stringify(updates.membership_tiers));

    await supabase.from('user_settings').update(dbUpdates).eq('user_id', user.id);
    setSettings(prev => ({ ...prev, ...updates }));
  };

  return { settings, loading, updateSettings, refetch: fetchSettings };
}
