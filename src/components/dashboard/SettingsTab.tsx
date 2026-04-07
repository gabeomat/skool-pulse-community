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
  const [communityContext, setCommunityContext] = useState(s.community_context);
  const [dirty, setDirty] = useState(false);

  const wordCount = communityContext.trim() ? communityContext.trim().split(/\s+/).length : 0;
  const overLimit = wordCount > 500;

  useEffect(() => {
    setCommunityName(s.community_name);
    setMrrGoal(s.mrr_goal);
    setCommunityContext(s.community_context);
  }, [s]);

  const handleSave = async () => {
    if (overLimit) {
      toast.error('Community context must be 500 words or fewer.');
      return;
    }
    await updateSettings({ community_name: communityName, mrr_goal: mrrGoal, community_context: communityContext });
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

      <div className="memphis-card-teal p-6">
        <h3 className="font-display font-bold text-xl mb-2">Community Context</h3>
        <p className="text-xs font-body text-muted-foreground mb-3">
          Describe your community, niche, target audience, and goals. This helps the AI Strategist give you more relevant, personalized insights.
        </p>
        <textarea
          value={communityContext}
          onChange={e => { setCommunityContext(e.target.value); setDirty(true); }}
          className={`memphis-input w-full text-sm h-28 resize-none ${overLimit ? 'border-destructive' : ''}`}
          placeholder="e.g. I run a paid Skool community for freelance designers learning to build productized services. Most members are mid-career designers earning $5-10k/mo who want to scale beyond trading time for money..."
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
