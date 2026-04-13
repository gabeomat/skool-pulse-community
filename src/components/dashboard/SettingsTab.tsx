import { useState, useEffect } from 'react';
import type { useSettings } from '@/hooks/useSettings';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import { toast } from 'sonner';

interface Props {
  settings: ReturnType<typeof useSettings>;
  entries: ReturnType<typeof useDailyEntries>;
}

interface Tier {
  label: string;
  price: number;
}

export default function SettingsTab({ settings, entries }: Props) {
  const { settings: s, updateSettings } = settings;
  const [communityName, setCommunityName] = useState(s.community_name);
  const [mrrGoal, setMrrGoal] = useState(s.mrr_goal);
  const [communityContext, setCommunityContext] = useState(s.community_context);
  const [tiers, setTiers] = useState<Tier[]>([]);
  const [dirty, setDirty] = useState(false);

  const wordCount = communityContext.trim() ? communityContext.trim().split(/\s+/).length : 0;
  const overLimit = wordCount > 500;

  useEffect(() => {
    setCommunityName(s.community_name);
    setMrrGoal(s.mrr_goal);
    setCommunityContext(s.community_context);
    const rawTiers = (s as any).membership_tiers;
    if (Array.isArray(rawTiers)) {
      setTiers(rawTiers);
    }
  }, [s]);

  const handleSave = async () => {
    if (overLimit) {
      toast.error('Community context must be 500 words or fewer.');
      return;
    }
    await updateSettings({
      community_name: communityName,
      mrr_goal: mrrGoal,
      community_context: communityContext,
    } as any);
    // Also update tiers
    const { supabase } = await import('@/integrations/supabase/client');
    const { useAuth } = await import('@/hooks/useAuth');
    // We need user id — get from settings hook's internal state
    await supabase.from('user_settings').update({ membership_tiers: tiers } as any).eq('community_name', communityName);
    setDirty(false);
    toast.success('Settings saved!');
  };

  const addTier = () => {
    setTiers(prev => [...prev, { label: '', price: 0 }]);
    setDirty(true);
  };

  const removeTier = (idx: number) => {
    setTiers(prev => prev.filter((_, i) => i !== idx));
    setDirty(true);
  };

  const updateTier = (idx: number, field: keyof Tier, value: string | number) => {
    setTiers(prev => prev.map((t, i) => i === idx ? { ...t, [field]: value } : t));
    setDirty(true);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* General Settings */}
      <div className="memphis-card-coral p-6">
        <h3 className="font-display font-bold text-xl mb-4">General Settings</h3>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-body font-medium text-foreground mb-1">Community Name</label>
            <input
              value={communityName}
              onChange={e => { setCommunityName(e.target.value); setDirty(true); }}
              className="memphis-input w-full"
              placeholder="My Awesome Community"
            />
          </div>

          <div>
            <label className="block text-sm font-body font-medium text-foreground mb-1">MRR Goal ($)</label>
            <input
              type="number"
              value={mrrGoal || ''}
              onChange={e => { setMrrGoal(e.target.value === '' ? 0 : parseFloat(e.target.value)); setDirty(true); }}
              className="memphis-input w-full"
            />
          </div>
        </div>
      </div>

      {/* Membership Tiers */}
      <div className="memphis-card-teal p-6">
        <h3 className="font-display font-bold text-xl mb-2">Membership Tiers</h3>
        <p className="text-xs font-body text-muted-foreground mb-4">
          Set your current pricing tiers. These show as quick-select buttons when logging new members. Changing prices here won't affect previously logged acquisitions.
        </p>

        <div className="space-y-3">
          {tiers.map((tier, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <input
                value={tier.label}
                onChange={e => updateTier(idx, 'label', e.target.value)}
                className="memphis-input flex-1 text-sm"
                placeholder="Tier name (e.g. Standard)"
              />
              <div className="flex items-center gap-1">
                <span className="text-sm font-body text-muted-foreground">$</span>
                <input
                  type="number"
                  step="0.01"
                  value={tier.price || ''}
                  onChange={e => updateTier(idx, 'price', parseFloat(e.target.value) || 0)}
                  className="memphis-input w-24 text-sm"
                  placeholder="0"
                />
              </div>
              <button onClick={() => removeTier(idx)} className="text-destructive hover:text-destructive/80 text-sm font-bold px-2">✕</button>
            </div>
          ))}
          <button onClick={addTier} className="memphis-btn-outline text-xs w-full">+ Add Tier</button>
        </div>
      </div>

      <div className="memphis-card-coral p-6">
        <h3 className="font-display font-bold text-xl mb-2">Community Context</h3>
        <p className="text-xs font-body text-muted-foreground mb-3">
          Describe your community, niche, target audience, and goals. This helps the AI Strategist give you more relevant, personalized insights.
        </p>
        <textarea
          value={communityContext}
          onChange={e => { setCommunityContext(e.target.value); setDirty(true); }}
          className={`memphis-input w-full text-sm h-28 resize-none ${overLimit ? 'border-destructive' : ''}`}
          placeholder="e.g. I run a paid Skool community for freelance designers learning to build productized services..."
        />
        <div className={`text-xs font-body mt-1 text-right ${overLimit ? 'text-destructive font-semibold' : 'text-muted-foreground'}`}>
          {wordCount}/500 words
        </div>
      </div>

      <button onClick={handleSave} disabled={!dirty || overLimit} className={`memphis-btn-primary w-full ${!dirty || overLimit ? 'opacity-50' : ''}`}>
        Save Settings
      </button>
    </div>
  );
}
