import { useState, useEffect } from 'react';
import type { useSettings } from '@/hooks/useSettings';
import { toast } from 'sonner';

interface Props {
  settings: ReturnType<typeof useSettings>;
}

export default function SettingsTab({ settings }: Props) {
  const { settings: s, updateSettings } = settings;
  const [communityName, setCommunityName] = useState(s.community_name);
  const [mrrGoal, setMrrGoal] = useState(s.mrr_goal);
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setCommunityName(s.community_name);
    setMrrGoal(s.mrr_goal);
  }, [s]);

  const handleSave = async () => {
    await updateSettings({ community_name: communityName, mrr_goal: mrrGoal });
    setDirty(false);
    toast.success('Settings saved!');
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

      <button onClick={handleSave} disabled={!dirty} className={`memphis-btn-primary w-full ${!dirty ? 'opacity-50' : ''}`}>
        Save Settings
      </button>
    </div>
  );
}
