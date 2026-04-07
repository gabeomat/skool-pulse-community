import { useMemo } from 'react';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import type { useSettings } from '@/hooks/useSettings';
import type { useTasks } from '@/hooks/useTasks';
import KpiCard from './KpiCard';
import AiStrategistCard from './AiStrategistCard';
import StrategicSnapshot from './StrategicSnapshot';
import MrrGoalBar from './MrrGoalBar';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { DollarSign, Users, ShieldCheck, TrendingUp, Activity, Calendar } from 'lucide-react';

interface Props {
  entries: ReturnType<typeof useDailyEntries>;
  settings: ReturnType<typeof useSettings>;
  tasks: ReturnType<typeof useTasks>;
}

const COLORS = ['hsl(12,76%,59%)', 'hsl(174,57%,39%)', 'hsl(43,76%,66%)', 'hsl(280,60%,55%)'];

export default function OverviewTab({ entries, settings }: Props) {
  const { entries: allEntries } = entries;
  const latest = allEntries.length > 0 ? allEntries[allEntries.length - 1] : null;
  const first = allEntries.length > 0 ? allEntries[0] : null;

  const mrrChange = first && latest && Number(first.mrr) > 0
    ? (((Number(latest.mrr) - Number(first.mrr)) / Number(first.mrr)) * 100).toFixed(1)
    : null;

  const totalConversions = useMemo(() => {
    return allEntries.reduce((sum, e) => {
      const tc = e.tier_conversions as Array<{ count: number }> | null;
      if (!tc) return sum;
      return sum + tc.reduce((s, t) => s + (t.count || 0), 0);
    }, 0);
  }, [allEntries]);

  const avgEngagement = useMemo(() => {
    if (allEntries.length === 0) return 0;
    const total = allEntries.reduce((sum, e) => sum + e.profile_activity + e.group_activity, 0);
    return (total / (allEntries.length * 2)).toFixed(1);
  }, [allEntries]);

  const tierMixData = useMemo(() => {
    const map: Record<string, number> = {};
    allEntries.forEach(e => {
      const tc = e.tier_conversions as Array<{ label: string; count: number }> | null;
      if (!tc) return;
      tc.forEach(t => {
        if (t.count > 0) map[t.label] = (map[t.label] || 0) + t.count;
      });
    });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [allEntries]);

  const mrrChartData = allEntries.map(e => ({
    date: e.date,
    mrr: Number(e.mrr),
  }));

  return (
    <div className="space-y-6">
      <MrrGoalBar current={Number(latest?.mrr || 0)} goal={settings.settings.mrr_goal} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Current MRR"
          value={`$${Number(latest?.mrr || 0).toLocaleString()}`}
          subtitle={mrrChange ? `${Number(mrrChange) >= 0 ? '+' : ''}${mrrChange}% from start` : undefined}
          icon={DollarSign}
          tiltClass="kpi-tilt-1"
          accentColor="primary"
        />
        <KpiCard title="Members" value={String(latest?.members || 0)} icon={Users} tiltClass="kpi-tilt-2" accentColor="secondary" />
        <KpiCard title="Retention" value={`${Number(latest?.retention || 0)}%`} icon={ShieldCheck} tiltClass="kpi-tilt-3" accentColor="tertiary" />
        <KpiCard title="Total Conversions" value={String(totalConversions)} icon={TrendingUp} tiltClass="kpi-tilt-4" accentColor="primary" />
        <KpiCard title="Avg. Engagement" value={String(avgEngagement)} icon={Activity} tiltClass="kpi-tilt-5" accentColor="secondary" />
        <KpiCard title="Days Tracked" value={String(allEntries.length)} icon={Calendar} tiltClass="kpi-tilt-6" accentColor="tertiary" />
      </div>

      {latest && <StrategicSnapshot entries={entries} />}

      {latest && <AiStrategistCard entry={latest} recentEntries={allEntries} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="memphis-card-coral p-5">
          <h3 className="font-display font-bold text-lg mb-4">MRR Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={mrrChartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Line type="monotone" dataKey="mrr" stroke="hsl(12,76%,59%)" strokeWidth={2.5} dot={{ r: 3 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="memphis-card-teal p-5">
          <h3 className="font-display font-bold text-lg mb-4">Membership Tier Mix</h3>
          {tierMixData.length > 0 ? (
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={tierMixData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} innerRadius={40} label>
                  {tierMixData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-muted-foreground text-sm text-center py-16">No conversion data yet. Log tier conversions in Skool Metrics.</p>
          )}
        </div>
      </div>
    </div>
  );
}
