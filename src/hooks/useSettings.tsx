import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export interface UserSettings {
  community_name: string;
  mrr_goal: number;
}

export function useSettings() {
  const { user } = useAuth();
  const [settings, setSettings] = useState<UserSettings>({
    community_name: '',
    mrr_goal: 5000,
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
      });
    } else {
      await supabase.from('user_settings').insert({ user_id: user.id });
    }
    setLoading(false);
  }, [user]);

  useEffect(() => { fetchSettings(); }, [fetchSettings]);

  const updateSettings = async (updates: Partial<UserSettings>) => {
    if (!user) return;
    await supabase.from('user_settings').update({
      community_name: updates.community_name ?? settings.community_name,
      mrr_goal: updates.mrr_goal ?? settings.mrr_goal,
    }).eq('user_id', user.id);
    setSettings(prev => ({ ...prev, ...updates }));
  };

  return { settings, loading, updateSettings, refetch: fetchSettings };
}
