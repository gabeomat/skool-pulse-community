import { useState, useEffect, useMemo } from 'react';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import type { useSettings } from '@/hooks/useSettings';
import type { useAcquisitions } from '@/hooks/useAcquisitions';
import type { useMonthlyRevenue } from '@/hooks/useMonthlyRevenue';
import KpiCard from './KpiCard';
import { toast } from 'sonner';
import { DollarSign, ShieldCheck, Users, TrendingUp, Eye, Trash2, UserPlus } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';

interface Props {
  entries: ReturnType<typeof useDailyEntries>;
  settings: ReturnType<typeof useSettings>;
  acquisitions: ReturnType<typeof useAcquisitions>;
  monthlyRevenue: ReturnType<typeof useMonthlyRevenue>;
}

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export default function MetricsTab({ entries, settings, acquisitions, monthlyRevenue }: Props) {
  const { entries: allEntries, upsertEntry, getEntryByDate, getPreviousEntry } = entries;
  const { breakdown } = acquisitions;

  const [date, setDate] = useState(yesterday());
  const [form, setForm] = useState({
    mrr: 0, retention: 0, members: 0, traffic: 0, discovery: 0,
    profile_activity: 0, group_activity: 0, one_thing: '',
    biggest_win: '', biggest_bottleneck: '', real_priority: '',
  });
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
    }
    setDirty(false);
  }, [date, allEntries.length]);

  const updateField = (field: string, value: string | number) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setDirty(true);
  };

  const handleSave = async () => {
    setSaving(true);
    const result = await upsertEntry({ date, ...form });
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
  const trafficEntries = allEntries.filter(e => e.traffic > 0);
  const avgTraffic = trafficEntries.length > 0 ? Math.round(trafficEntries.reduce((s, e) => s + e.traffic, 0) / trafficEntries.length) : 0;
  const discoveryEntries = allEntries.filter(e => e.discovery > 0);
  const avgDiscovery = discoveryEntries.length > 0 ? Math.round(discoveryEntries.reduce((s, e) => s + e.discovery, 0) / discoveryEntries.length) : 0;

  const retentionData = allEntries.map(e => ({ date: e.date, retention: Number(e.retention) }));
  const trafficData = allEntries.map(e => ({ date: e.date, traffic: e.traffic, discovery: e.discovery }));
  const activityData = allEntries.map(e => ({ date: e.date, profile: e.profile_activity, group: e.group_activity }));
  const mrrData = allEntries.map(e => ({ date: e.date, mrr: Number(e.mrr) }));

  return (
    <div className="space-y-6">
      {/* Daily Entry Form */}
      <div className="memphis-card-coral p-6">
        <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
          <h3 className="font-display font-bold text-xl">Daily Entry</h3>
          {dirty && <span className="text-xs font-body text-foreground font-semibold bg-tertiary/20 px-3 py-1 rounded-full">⚠ Unsaved changes</span>}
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

        <button onClick={handleSave} disabled={saving} className="memphis-btn-primary">
          {saving ? 'Saving...' : getEntryByDate(date) ? 'Update Entry' : 'Save Entry'}
        </button>
      </div>

      <AcquisitionSection acquisitions={acquisitions} settings={settings} monthlyRevenue={monthlyRevenue} />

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
            <LineChart data={mrrData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="mrr" stroke="hsl(193,50%,35%)" strokeWidth={2} /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card-teal p-5">
          <h3 className="font-display font-bold text-sm mb-3">Retention %</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={retentionData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis domain={[80, 100]} tick={{ fontSize: 10 }} /><Tooltip /><Line type="monotone" dataKey="retention" stroke="hsl(30,90%,55%)" strokeWidth={2} /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card-yellow p-5">
          <h3 className="font-display font-bold text-sm mb-3">Traffic & Discovery</h3>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trafficData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis yAxisId="left" tick={{ fontSize: 10 }} /><YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} /><Tooltip /><Line yAxisId="left" type="monotone" dataKey="traffic" stroke="hsl(193,50%,35%)" strokeWidth={2} /><Line yAxisId="right" type="monotone" dataKey="discovery" stroke="hsl(30,90%,55%)" strokeWidth={2} /><Legend /></LineChart>
          </ResponsiveContainer>
        </div>
        <div className="memphis-card p-5 border-t-4 border-t-secondary">
          <h3 className="font-display font-bold text-sm mb-3">Community Activity</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={activityData}><CartesianGrid strokeDasharray="3 3" /><XAxis dataKey="date" tick={{ fontSize: 10 }} /><YAxis tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="profile" fill="hsl(193,59%,70%)" name="Profile" /><Bar dataKey="group" fill="hsl(193,50%,35%)" name="Group" /><Legend /></BarChart>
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

function AcquisitionSection({ acquisitions, settings, monthlyRevenue }: { acquisitions: ReturnType<typeof useAcquisitions>; settings: ReturnType<typeof useSettings>; monthlyRevenue: ReturnType<typeof useMonthlyRevenue> }) {
  const { acquisitions: allAcqs, addAcquisition, deleteAcquisition, breakdown } = acquisitions;
  const tiers = (settings.settings as any).membership_tiers as Array<{ label: string; price: number }> | undefined;

  const today = new Date().toISOString().split('T')[0];
  const [acqDate, setAcqDate] = useState(today);
  const [acqCount, setAcqCount] = useState(1);
  const [acqPrice, setAcqPrice] = useState(0);
  const [acqInterval, setAcqInterval] = useState('month');
  const [acqNote, setAcqNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleAdd = async () => {
    setSaving(true);
    const result = await addAcquisition({
      date: acqDate,
      count: acqCount,
      tier_price: acqPrice,
      interval: acqInterval,
      note: acqNote,
    });
    setSaving(false);
    if (result?.error) {
      toast.error('Failed to add acquisition');
    } else {
      toast.success('Acquisition logged!');
      setAcqCount(1);
      setAcqPrice(0);
      setAcqNote('');
    }
  };

  const handleDelete = async (id: string) => {
    const result = await deleteAcquisition(id);
    if (result?.error) {
      toast.error('Failed to delete');
    } else {
      toast.success('Deleted');
    }
  };

  const selectTier = (price: number, label: string) => {
    setAcqPrice(price);
    setAcqNote(label);
    if (price === 0) setAcqInterval('free');
  };

  return (
    <div className="memphis-card-teal p-6">
      <div className="flex items-center gap-2 mb-4">
        <UserPlus size={20} />
        <h3 className="font-display font-bold text-xl">Log New Members</h3>
      </div>

      {/* Quick tier buttons */}
      {tiers && tiers.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          <span className="text-xs font-body text-muted-foreground self-center">Quick select:</span>
          {tiers.map((t, i) => (
            <button
              key={i}
              onClick={() => selectTier(t.price, t.label)}
              className={`text-xs px-3 py-1.5 rounded-lg border-2 border-foreground font-display font-semibold transition-colors ${
                acqPrice === t.price && acqNote === t.label ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'
              }`}
            >
              {t.label} (${t.price})
            </button>
          ))}
          <button
            onClick={() => selectTier(0, 'Free')}
            className={`text-xs px-3 py-1.5 rounded-lg border-2 border-foreground font-display font-semibold transition-colors ${
              acqInterval === 'free' && acqPrice === 0 ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-muted'
            }`}
          >
            Free ($0)
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-4">
        <div>
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Date</label>
          <input type="date" value={acqDate} onChange={e => setAcqDate(e.target.value)} className="memphis-input w-full text-sm" />
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Count</label>
          <input type="number" min="1" value={acqCount} onChange={e => setAcqCount(parseInt(e.target.value) || 1)} className="memphis-input w-full text-sm" />
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Price ($)</label>
          <input type="number" step="0.01" value={acqPrice || ''} onChange={e => setAcqPrice(parseFloat(e.target.value) || 0)} className="memphis-input w-full text-sm" placeholder="Any amount" />
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Interval</label>
          <select value={acqInterval} onChange={e => setAcqInterval(e.target.value)} className="memphis-input w-full text-sm">
            <option value="month">Monthly</option>
            <option value="year">Annual</option>
            <option value="free">Free</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-body font-medium text-muted-foreground mb-1">Note</label>
          <input type="text" value={acqNote} onChange={e => setAcqNote(e.target.value)} className="memphis-input w-full text-sm" placeholder="e.g. Standard" />
        </div>
      </div>

      <button onClick={handleAdd} disabled={saving} className="memphis-btn-primary text-sm">
        {saving ? 'Saving...' : 'Log Acquisition'}
      </button>

      {/* Breakdown summary */}
      <div className="mt-4 grid grid-cols-3 gap-3 text-sm font-body">
        <div className="bg-card p-3 rounded-lg border-2 border-foreground">
          <div className="text-muted-foreground text-xs">Total New</div>
          <div className="font-bold">{breakdown.totalMembers}</div>
        </div>
        <MonthlyRevenueInput label="Monthly New MRR ($)" field="new_mrr" monthlyRevenue={monthlyRevenue} />
        <MonthlyRevenueInput label="Monthly Churn Revenue ($)" field="churn_revenue" monthlyRevenue={monthlyRevenue} />
      </div>

      {/* Recent acquisitions */}
      {allAcqs.length > 0 && (
        <div className="mt-4">
          <h4 className="font-display font-bold text-sm mb-2">Recent Acquisitions</h4>
          <div className="memphis-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-body">
                <thead>
                  <tr className="bg-muted">
                    <th className="px-3 py-2 text-left font-semibold text-foreground">Date</th>
                    <th className="px-3 py-2 text-left font-semibold text-foreground">Count</th>
                    <th className="px-3 py-2 text-left font-semibold text-foreground">Price</th>
                    <th className="px-3 py-2 text-left font-semibold text-foreground">Interval</th>
                    <th className="px-3 py-2 text-left font-semibold text-foreground">Note</th>
                    <th className="px-3 py-2 text-left font-semibold text-foreground"></th>
                  </tr>
                </thead>
                <tbody>
                  {[...allAcqs].reverse().slice(0, 20).map(a => (
                    <tr key={a.id} className="border-t border-muted">
                      <td className="px-3 py-2">{a.date}</td>
                      <td className="px-3 py-2">{a.count}</td>
                      <td className="px-3 py-2">${Number(a.tier_price)}</td>
                      <td className="px-3 py-2 capitalize">{a.interval === 'year' ? 'Annual' : a.interval === 'free' ? 'Free' : 'Monthly'}</td>
                      <td className="px-3 py-2">{a.note}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => handleDelete(a.id)} className="text-destructive hover:text-destructive/80">
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function MonthlyRevenueInput({ label, field, monthlyRevenue }: { label: string; field: 'new_mrr' | 'churn_revenue'; monthlyRevenue: ReturnType<typeof useMonthlyRevenue> }) {
  const { currentRecord, upsertMonthlyRevenue } = monthlyRevenue;
  const currentMonth = new Date().toISOString().slice(0, 7) + '-01';
  const [value, setValue] = useState(currentRecord ? Number(currentRecord[field]) : 0);
  const [saved, setSaved] = useState(true);

  useEffect(() => {
    setValue(currentRecord ? Number(currentRecord[field]) : 0);
    setSaved(true);
  }, [currentRecord, field]);

  const handleSave = async () => {
    const other = field === 'new_mrr' ? 'churn_revenue' : 'new_mrr';
    const otherVal = currentRecord ? Number(currentRecord[other]) : 0;
    const result = await upsertMonthlyRevenue(
      currentMonth,
      field === 'new_mrr' ? value : otherVal,
      field === 'churn_revenue' ? value : otherVal
    );
    if (result?.error) {
      toast.error('Failed to save');
    } else {
      toast.success('Saved!');
      setSaved(true);
    }
  };

  return (
    <div className="bg-card p-3 rounded-lg border-2 border-foreground">
      <div className="text-muted-foreground text-xs mb-1">{label}</div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          step="0.01"
          value={value || ''}
          onChange={e => { setValue(parseFloat(e.target.value) || 0); setSaved(false); }}
          className="memphis-input w-full text-sm font-bold"
          placeholder="0"
        />
        {!saved && (
          <button onClick={handleSave} className="text-xs font-display font-semibold text-primary hover:underline whitespace-nowrap">
            Save
          </button>
        )}
      </div>
    </div>
  );
}
