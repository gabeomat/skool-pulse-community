import { useState, useEffect, useMemo } from 'react';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import type { useSettings } from '@/hooks/useSettings';
import type { MembershipTier } from '@/hooks/useSettings';
import KpiCard from './KpiCard';
import { toast } from 'sonner';
import { DollarSign, ShieldCheck, Users, TrendingUp, Eye } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

interface Props {
  entries: ReturnType<typeof useDailyEntries>;
  settings: ReturnType<typeof useSettings>;
}

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export default function MetricsTab({ entries, settings }: Props) {
  const { entries: allEntries, upsertEntry, getEntryByDate, getPreviousEntry } = entries;
  const tiers = settings.settings.membership_tiers as MembershipTier[];

  const [date, setDate] = useState(yesterday());
  const [form, setForm] = useState({
    mrr: 0, retention: 0, members: 0, traffic: 0, discovery: 0,
    profile_activity: 0, group_activity: 0, one_thing: '',
    biggest_win: '', biggest_bottleneck: '', real_priority: '',
  });
  const [tierConversions, setTierConversions] = useState<Array<{ label: string; count: number }>>([]);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const existing = getEntryByDate(date);
    if (existing) {
      setForm({
        mrr: Number(existing.mrr), retention: Number(existing.retention), members: existing.members,
        traffic: existing.traffic, discovery: existing.discovery,
        profile_activity: existing.profile_activity, group_activity: existing.group_activity,
        one_thing: existing.one_thing, biggest_win: existing.biggest_win,
        biggest_bottleneck: existing.biggest_bottleneck, real_priority: existing.real_priority,
      });
      setTierConversions(
        (existing.tier_conversions as Array<{ label: string; count: number }>) || tiers.map(t => ({ label: t.label, count: 0 }))
      );
    } else {
      const prev = getPreviousEntry(date);
      if (prev) {
        setForm({
          mrr: Number(prev.mrr), retention: Number(prev.retention), members: prev.members,
          traffic: prev.traffic, discovery: prev.discovery,
          profile_activity: prev.profile_activity, group_activity: prev.group_activity,
          one_thing: '', biggest_win: '', biggest_bottleneck: '', real_priority: '',
        });
      } else {
        setForm({ mrr: 0, retention: 0, members: 0, traffic: 0, discovery: 0, profile_activity: 0, group_activity: 0, one_thing: '', biggest_win: '', biggest_bottleneck: '', real_priority: '' });
      }
      setTierConversions(tiers.map(t => ({ label: t.label, count: 0 })));
    }
    setDirty(false);
  }, [date, allEntries.length]);

  const updateField = (field: string, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await upsertEntry({
      date,
      ...form,
      tier_conversions: JSON.parse(JSON.stringify(tierConversions)),
    });
    setSaving(false);
    if (result?.error) {
      toast.error('Failed to save entry');
    } else {
      toast.success('Entry saved!');
      setDirty(false);
    }
  };

  const exportCsv = () => {
    const headers = ['Date', 'MRR', 'Retention', 'Members', 'Traffic', 'Discovery', 'Profile Activity', 'Group Activity', 'One Thing'];
    const rows = allEntries.map(e => [e.date, e.mrr, e.retention, e.members, e.traffic, e.discovery, e.profile_activity, e.group_activity, `"${e.one_thing}"`]);
    const csv = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'skool-metrics.csv'; a.click();
    URL.revokeObjectURL(url);
  };

  const latest = allEntries[allEntries.length - 1];
  const avgTraffic = allEntries.length > 0 ? Math.round(allEntries.reduce((s, e) => s + e.traffic, 0) / allEntries.length) : 0;
  const avgDiscovery = allEntries.length > 0 ? Math.round(allEntries.reduce((s, e) => s + e.discovery, 0) / allEntries.length) : 0;

  const retentionData = allEntries.map(e => ({ date: e.date, retention: Number(e.retention) }));
  const trafficData = allEntries.map(e => ({ date: e.date, traffic: e.traffic, discovery: e.discovery }));
  const activityData = allEntries.map(e => ({ date: e.date, profile: e.profile_activity, group: e.group_activity }));
  const mrrData = allEntries.map(e => ({ date: e.date, mrr: Number(e.mrr) }));

  return (
    <div className="space-y-6">
      {/* Entry Form */}
      <div className="memphis-card-coral p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-display font-bold text-xl">Daily Entry</h3>
          {dirty && <span className="text-xs font-body text-primary font-semibold bg-primary/10 px-3 py-1 rounded-full">⚠ Unsaved changes</span>}
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
          <div>
            <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Date</label>
            <input type="date" value={date} onChange={e => setDate(e.target.value)} className="memphis-input w-full text-sm" />
          </div>
          {[
            { label: 'MRR ($)', field: 'mrr', step: '0.01' },
            { label: 'Retention (%)', field: 'retention', step: '0.1' },
            { label: 'Members', field: 'members', step: '1' },
            { label: 'Traffic', field: 'traffic', step: '1' },
            { label: 'Discovery', field: 'discovery', step: '1' },
            { label: 'Profile Activity', field: 'profile_activity', step: '1' },
            { label: 'Group Activity', field: 'group_activity', step: '1' },
          ].map(f => (
            <div key={f.field}>
              <label className="block text-xs font-body font-medium text-muted-foreground mb-1">{f.label}</label>
              <input
                type="number"
                step={f.step}
                value={(form as Record<string, string | number>)[f.field]}
                onChange={e => updateField(f.field, f.step === '1' ? parseInt(e.target.value) || 0 : parseFloat(e.target.value) || 0)}
                className="memphis-input w-full text-sm"
              />
            </div>
          ))}
        </div>

        <div className="mb-4">
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">One Thing — What's your #1 priority today?</label>
          <input
            type="text" value={form.one_thing}
            onChange={e => updateField('one_thing', e.target.value)}
            className="memphis-input w-full text-sm"
            placeholder="e.g. Launch the new welcome sequence"
          />
        </div>

        {/* CEO Notes */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
          <div>
            <label className="block text-xs font-body font-medium text-muted-foreground mb-1">🏆 Biggest Win</label>
            <textarea value={form.biggest_win} onChange={e => updateField('biggest_win', e.target.value)} className="memphis-input w-full text-sm h-20 resize-none" placeholder="What went well today?" />
          </div>
          <div>
            <label className="block text-xs font-body font-medium text-muted-foreground mb-1">🚧 Biggest Bottleneck</label>
            <textarea value={form.biggest_bottleneck} onChange={e => updateField('biggest_bottleneck', e.target.value)} className="memphis-input w-full text-sm h-20 resize-none" placeholder="What's blocking progress?" />
          </div>
          <div>
            <label className="block text-xs font-body font-medium text-muted-foreground mb-1">🎯 Real Priority</label>
            <textarea value={form.real_priority} onChange={e => updateField('real_priority', e.target.value)} className="memphis-input w-full text-sm h-20 resize-none" placeholder="What actually matters most right now?" />
          </div>
        </div>

        {/* Tier Conversions */}
        {tiers.length > 0 && (
          <div className="mb-4">
            <label className="block text-xs font-body font-medium text-muted-foreground mb-2">📊 Log Conversions</label>
            <div className="flex flex-wrap gap-3">
              {tierConversions.map((tc, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs font-body font-medium">{tc.label}</span>
                  <input
                    type="number" min={0} value={tc.count}
                    onChange={e => {
                      const updated = [...tierConversions];
                      updated[i] = { ...updated[i], count: parseInt(e.target.value) || 0 };
                      setTierConversions(updated);
                      setDirty(true);
                    }}
                    className="memphis-input w-16 text-sm text-center"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        <button onClick={handleSave} disabled={saving} className="memphis-btn-primary">
          {saving ? 'Saving...' : getEntryByDate(date) ? 'Update Entry' : 'Save Entry'}
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <KpiCard title="Latest MRR" value={`$${Number(latest?.mrr || 0).toLocaleString()}`} icon={DollarSign} tiltClass="kpi-tilt-1" accentColor="primary" />
        <KpiCard title="Retention" value={`${Number(latest?.retention || 0)}%`} icon={ShieldCheck} tiltClass="kpi-tilt-2" accentColor="secondary" />
        <KpiCard title="Members" value={String(latest?.members || 0)} icon={Users} tiltClass="kpi-tilt-3" accentColor="tertiary" />
        <KpiCard title="Avg Traffic" value={String(avgTraffic)} icon={TrendingUp} tiltClass="kpi-tilt-4" accentColor="primary" />
        <KpiCard title="Avg Discovery" value={String(avgDiscovery)} icon={Eye} tiltClass="kpi-tilt-5" accentColor="secondary" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="memphis-card-coral p-5">
          <h3 className="font-display font-bold text-sm mb-3">MRR Over Time</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={mrrData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="mrr" stroke="hsl(12,76%,59%)" strokeWidth={2} /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card-teal p-5">
          <h3 className="font-display font-bold text-sm mb-3">Retention %</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={retentionData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis domain={[80, 100]} tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="retention" stroke="hsl(174,57%,39%)" strokeWidth={2} /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card-yellow p-5">
          <h3 className="font-display font-bold text-sm mb-3">Traffic & Discovery</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trafficData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis yAxisId="left" tick={{ fontSize: 10 }} /><YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} /><Tooltip /><Line yAxisId="left" type="monotone" dataKey="traffic" stroke="hsl(12,76%,59%)" strokeWidth={2} /><Line yAxisId="right" type="monotone" dataKey="discovery" stroke="hsl(174,57%,39%)" strokeWidth={2} /><Legend /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card p-5 border-t-4 border-t-secondary">
          <h3 className="font-display font-bold text-sm mb-3">Community Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={activityData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="profile" fill="hsl(12,76%,59%)" name="Profile" /><Bar dataKey="group" fill="hsl(174,57%,39%)" name="Group" /><Legend /></BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Export + Table */}
      <div className="flex justify-end">
        <button onClick={exportCsv} className="memphis-btn-outline text-xs">Export CSV</button>
      </div>

      <div className="memphis-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-body">
            <thead>
              <tr className="bg-muted">
                {['Date', 'MRR', 'Ret%', 'Members', 'Traffic', 'Discovery', 'Profile', 'Group', 'One Thing'].map(h => (
                  <th key={h} className="px-3 py-2 text-left font-semibold text-foreground">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...allEntries].reverse().map(e => (
                <tr key={e.id} className="border-t border-muted hover:bg-muted/50 cursor-pointer" onClick={() => setDate(e.date)}>
                  <td className="px-3 py-2">{e.date}</td>
                  <td className="px-3 py-2">${Number(e.mrr).toLocaleString()}</td>
                  <td className="px-3 py-2">{Number(e.retention)}%</td>
                  <td className="px-3 py-2">{e.members}</td>
                  <td className="px-3 py-2">{e.traffic}</td>
                  <td className="px-3 py-2">{e.discovery}</td>
                  <td className="px-3 py-2">{e.profile_activity}</td>
                  <td className="px-3 py-2">{e.group_activity}</td>
                  <td className="px-3 py-2 max-w-[200px] truncate">{e.one_thing}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {allEntries.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">No entries yet. Start logging your metrics above!</p>}
        </div>
      </div>
    </div>
  );
}
