import { useMemo } from 'react';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import type { useSettings } from '@/hooks/useSettings';
import type { useTasks } from '@/hooks/useTasks';
import type { useAcquisitions } from '@/hooks/useAcquisitions';
import KpiCard from './KpiCard';
import AiStrategistCard from './AiStrategistCard';
import StrategicSnapshot from './StrategicSnapshot';
import MrrGoalBar from './MrrGoalBar';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DollarSign, Users, ShieldCheck, Activity, Calendar, UserPlus } from 'lucide-react';

interface Props {
  entries: ReturnType<typeof useDailyEntries>;
  settings: ReturnType<typeof useSettings>;
  tasks: ReturnType<typeof useTasks>;
  acquisitions: ReturnType<typeof useAcquisitions>;
}

export default function OverviewTab({ entries, settings, tasks, acquisitions }: Props) {
  const { entries: allEntries } = entries;
  const { breakdown } = acquisitions;
  const latest = allEntries.length > 0 ? allEntries[allEntries.length - 1] : null;
  const first = allEntries.length > 0 ? allEntries[0] : null;

  // Current MRR = baseline (from first daily entry) + acquisition MRR
  const baselineMrr = first ? Number(first.mrr) : 0;
  const baselineMembers = first ? first.members : 0;
  const currentMrr = baselineMrr + breakdown.acquisitionMrr;
  const currentMembers = baselineMembers + breakdown.totalMembers;

  const avgEngagement = useMemo(() => {
    if (allEntries.length === 0) return 0;
    const total = allEntries.reduce((sum, e) => sum + e.profile_activity + e.group_activity, 0);
    return (total / (allEntries.length * 2)).toFixed(1);
  }, [allEntries]);

  const mrrChartData = allEntries.map(e => ({
    date: e.date,
    mrr: Number(e.mrr),
  }));

  return (
    <div className="space-y-6">
      <MrrGoalBar current={currentMrr} goal={settings.settings.mrr_goal} />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        <KpiCard
          title="Current MRR"
          value={`$${currentMrr.toLocaleString()}`}
          subtitle={`$${baselineMrr} base + $${breakdown.acquisitionMrr} new`}
          icon={DollarSign}
          tiltClass="kpi-tilt-1"
          accentColor="primary"
        />
        <KpiCard title="Members" value={String(currentMembers)} subtitle={`${breakdown.freeMembers} free · ${breakdown.paidMembers} paid`} icon={Users} tiltClass="kpi-tilt-2" accentColor="secondary" />
        <KpiCard title="Retention" value={`${Number(latest?.retention || 0)}%`} icon={ShieldCheck} tiltClass="kpi-tilt-3" accentColor="tertiary" />
        <KpiCard title="Avg. Engagement" value={String(avgEngagement)} icon={Activity} tiltClass="kpi-tilt-4" accentColor="primary" />
        <KpiCard title="Days Tracked" value={String(allEntries.length)} icon={Calendar} tiltClass="kpi-tilt-5" accentColor="secondary" />
        <KpiCard title="New Members" value={String(breakdown.totalMembers)} subtitle={`${breakdown.monthlyMembers} mo · ${breakdown.annualMembers} yr`} icon={UserPlus} tiltClass="kpi-tilt-1" accentColor="tertiary" />
      </div>

      {latest && <StrategicSnapshot entries={entries} />}

      {latest && <AiStrategistCard entry={latest} recentEntries={allEntries} communityContext={settings.settings.community_context} acquisitionBreakdown={breakdown} />}

      <div className="memphis-card-coral p-5">
        <h3 className="font-display font-bold text-lg mb-4">MRR Trend</h3>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={mrrChartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 11 }} />
            <Tooltip />
            <Line type="monotone" dataKey="mrr" stroke="hsl(193,50%,35%)" strokeWidth={2.5} dot={{ r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
