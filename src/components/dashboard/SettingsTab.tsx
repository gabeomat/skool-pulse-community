import { useState, useEffect, useRef } from 'react';
import type { useSettings } from '@/hooks/useSettings';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import type { useMonthlyEntries } from '@/hooks/useMonthlyEntries';
import { parseSkoolCSV, reconstructHistory, type ImportSummary } from '@/lib/csvImport';
import { toast } from 'sonner';
import { Upload, FileText, CheckCircle, AlertCircle } from 'lucide-react';

interface Props {
  settings: ReturnType<typeof useSettings>;
  entries: ReturnType<typeof useDailyEntries>;
  monthly: ReturnType<typeof useMonthlyEntries>;
}

export default function SettingsTab({ settings, entries, monthly }: Props) {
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

  // CSV Import state
  const [activeFile, setActiveFile] = useState<File | null>(null);
  const [churnedFile, setChurnedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportSummary | null>(null);
  const [importing, setImporting] = useState(false);
  const [imported, setImported] = useState(false);
  const activeRef = useRef<HTMLInputElement>(null);
  const churnedRef = useRef<HTMLInputElement>(null);

  const handleParse = async () => {
    if (!activeFile && !churnedFile) {
      toast.error('Please select at least one CSV file.');
      return;
    }

    const readFile = (f: File): Promise<string> =>
      new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsText(f);
      });

    try {
      const activeText = activeFile ? await readFile(activeFile) : '';
      const churnedText = churnedFile ? await readFile(churnedFile) : '';

      const activeMembers = activeText ? parseSkoolCSV(activeText) : [];
      const churnedMembers = churnedText ? parseSkoolCSV(churnedText) : [];

      if (activeMembers.length === 0 && churnedMembers.length === 0) {
        toast.error('No valid member rows found. Check that your CSVs have JoinedDate and Price columns.');
        return;
      }

      const summary = reconstructHistory(activeMembers, churnedMembers);
      setPreview(summary);
      setImported(false);
    } catch {
      toast.error('Failed to parse CSV files.');
    }
  };

  const handleImport = async () => {
    if (!preview) return;
    setImporting(true);

    try {
      for (const snap of preview.months) {
        // Upsert monthly_entries
        await monthly.upsertEntry({
          month: snap.month,
          new_mrr: snap.newMrr,
          churn_revenue: snap.churnRevenue,
        });

        // Upsert daily_entries (1st of month snapshot)
        await entries.upsertEntry({
          date: snap.month,
          mrr: snap.mrr,
          members: snap.members,
        });
      }

      setImported(true);
      toast.success(`Imported ${preview.months.length} months of data!`);
    } catch {
      toast.error('Import failed. Please try again.');
    } finally {
      setImporting(false);
    }
  };

  const formatMonth = (m: string) => {
    const d = new Date(m + 'T00:00:00');
    return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      {/* CSV Import Card */}
      <div className="memphis-card-coral p-6">
        <div className="flex items-center gap-2 mb-2">
          <Upload size={20} />
          <h3 className="font-display font-bold text-xl">Import Skool Data</h3>
        </div>
        <p className="text-xs font-body text-muted-foreground mb-4">
          Upload your Skool community member CSVs to automatically backfill historical metrics. No personal data is stored — only aggregated monthly numbers.
        </p>

        <div className="space-y-3">
          {/* Active Members File */}
          <div>
            <label className="block text-sm font-body font-medium text-foreground mb-1">
              Active Members CSV
            </label>
            <div
              onClick={() => activeRef.current?.click()}
              className="memphis-input w-full flex items-center gap-2 cursor-pointer text-sm"
            >
              <FileText size={14} className="text-muted-foreground shrink-0" />
              <span className={activeFile ? 'text-foreground' : 'text-muted-foreground'}>
                {activeFile ? activeFile.name : 'Click to select file…'}
              </span>
            </div>
            <input
              ref={activeRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={e => { setActiveFile(e.target.files?.[0] || null); setPreview(null); }}
            />
          </div>

          {/* Churned Members File */}
          <div>
            <label className="block text-sm font-body font-medium text-foreground mb-1">
              Churned Members CSV
            </label>
            <div
              onClick={() => churnedRef.current?.click()}
              className="memphis-input w-full flex items-center gap-2 cursor-pointer text-sm"
            >
              <FileText size={14} className="text-muted-foreground shrink-0" />
              <span className={churnedFile ? 'text-foreground' : 'text-muted-foreground'}>
                {churnedFile ? churnedFile.name : 'Click to select file…'}
              </span>
            </div>
            <input
              ref={churnedRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={e => { setChurnedFile(e.target.files?.[0] || null); setPreview(null); }}
            />
          </div>

          <button
            onClick={handleParse}
            disabled={!activeFile && !churnedFile}
            className={`memphis-btn-outline w-full text-sm ${!activeFile && !churnedFile ? 'opacity-50' : ''}`}
          >
            Preview Import
          </button>
        </div>

        {/* Preview Summary */}
        {preview && (
          <div className="mt-4 p-4 rounded-lg border-2 border-foreground bg-muted/50 space-y-3">
            <div className="flex items-center gap-2">
              {imported ? (
                <CheckCircle size={16} className="text-secondary" />
              ) : (
                <AlertCircle size={16} className="text-primary" />
              )}
              <span className="font-display font-semibold text-sm">
                {imported ? 'Import Complete' : 'Preview Summary'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-sm font-body">
              <div>
                <span className="text-muted-foreground">Active members:</span>{' '}
                <span className="font-semibold">{preview.activeCount}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Churned members:</span>{' '}
                <span className="font-semibold">{preview.churnedCount}</span>
              </div>
              <div>
                <span className="text-muted-foreground">Date range:</span>{' '}
                <span className="font-semibold">
                  {formatMonth(preview.dateRange.from)} – {formatMonth(preview.dateRange.to)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Months:</span>{' '}
                <span className="font-semibold">{preview.months.length}</span>
              </div>
            </div>

            {/* Latest month snapshot */}
            {preview.months.length > 0 && (
              <div className="text-xs font-body text-muted-foreground">
                Latest month ({formatMonth(preview.months[preview.months.length - 1].month)}):
                {' '}{preview.months[preview.months.length - 1].members} members,
                {' '}${preview.months[preview.months.length - 1].mrr.toLocaleString()} MRR
              </div>
            )}

            {!imported && (
              <button
                onClick={handleImport}
                disabled={importing}
                className={`memphis-btn-primary w-full text-sm ${importing ? 'opacity-50' : ''}`}
              >
                {importing ? 'Importing…' : `Import ${preview.months.length} Months of Data`}
              </button>
            )}
          </div>
        )}
      </div>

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
