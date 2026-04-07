import { useState, useEffect } from 'react';
import type { useSettings, MembershipTier } from '@/hooks/useSettings';
import { toast } from 'sonner';
import { Plus, Trash2 } from 'lucide-react';

interface Props {
  settings: ReturnType<typeof useSettings>;
}

export default function SettingsTab({ settings }: Props) {
  const { settings: s, updateSettings } = settings;
  const [communityName, setCommunityName] = useState(s.community_name);
  const [mrrGoal, setMrrGoal] = useState(s.mrr_goal);
  const [tiers, setTiers] = useState<MembershipTier[]>(s.membership_tiers);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setCommunityName(s.community_name);
    setMrrGoal(s.mrr_goal);
    setTiers(s.membership_tiers);
  }, [s]);

  const handleSave = async () => {
    await updateSettings({ community_name: communityName, mrr_goal: mrrGoal, membership_tiers: tiers });
    setDirty(false);
    toast.success('Settings saved!');
  };

  const addTier = () => {
    if (tiers.length >= 4) return;
    setTiers([...tiers, { label: '', price: 0 }]);
    setDirty(true);
  };

  const removeTier = (i: number) => {
    setTiers(tiers.filter((_, idx) => idx !== i));
    setDirty(true);
  };

  const updateTier = (i: number, field: 'label' | 'price', value: string | number) => {
    const updated = [...tiers];
    updated[i] = { ...updated[i], [field]: value };
    setTiers(updated);
    setDirty(true);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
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

      <div className="memphis-card-teal p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-bold text-xl">Membership Tiers</h3>
          {tiers.length < 4 && (
            <button onClick={addTier} className="memphis-btn-outline text-xs flex items-center gap-1 px-3 py-1.5">
              <Plus size={14} /> Add Tier
            </button>
          )}
        </div>

        <div className="space-y-3">
          {tiers.map((tier, i) => (
            <div key={i} className="flex items-center gap-3">
              <input
                value={tier.label}
                onChange={e => updateTier(i, 'label', e.target.value)}
                className="memphis-input flex-1 text-sm"
                placeholder="Tier name"
              />
              <div className="flex items-center gap-1">
                <span className="text-sm font-body">$</span>
                <input
                  type="number"
                  value={tier.price || ''}
                  onChange={e => updateTier(i, 'price', e.target.value === '' ? 0 : parseFloat(e.target.value))}
                  className="memphis-input w-24 text-sm"
                  placeholder="Price"
                />
              </div>
              <button onClick={() => removeTier(i)} className="text-destructive hover:text-destructive/80">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <button onClick={handleSave} disabled={!dirty} className={`memphis-btn-primary w-full ${!dirty ? 'opacity-50' : ''}`}>
        Save Settings
      </button>
    </div>
  );
}
