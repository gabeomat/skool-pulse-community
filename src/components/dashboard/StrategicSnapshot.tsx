import { useMemo } from 'react';
import type { useDailyEntries } from '@/hooks/useDailyEntries';
import { Zap, AlertTriangle, Target } from 'lucide-react';

interface Props {
  entries: ReturnType<typeof useDailyEntries>;
}

export default function StrategicSnapshot({ entries }: Props) {
  const { entries: all } = entries;
  const latest = all.length > 0 ? all[all.length - 1] : null;
  const prev = all.length > 1 ? all[all.length - 2] : null;

  const signals = useMemo(() => {
    if (!latest) return { changed: [], looksOff: [], focus: [] };

    const changed: string[] = [];
    const looksOff: string[] = [];
    const focus: string[] = [];

    if (prev) {
      const mrrDelta = Number(latest.mrr) - Number(prev.mrr);
      if (mrrDelta !== 0) changed.push(`MRR ${mrrDelta > 0 ? '+' : ''}$${mrrDelta}`);
      const retDelta = Number(latest.retention) - Number(prev.retention);
      if (retDelta !== 0) changed.push(`Retention ${retDelta > 0 ? '+' : ''}${retDelta.toFixed(1)}%`);
      const memDelta = latest.members - prev.members;
      if (memDelta !== 0) changed.push(`Members ${memDelta > 0 ? '+' : ''}${memDelta}`);
      const trafDelta = latest.traffic - prev.traffic;
      if (trafDelta !== 0) changed.push(`Traffic ${trafDelta > 0 ? '+' : ''}${trafDelta}`);

      if (Number(latest.retention) < 90) looksOff.push('Retention below 90% — needs attention');
      if (Number(latest.retention) < Number(prev.retention)) looksOff.push('Retention is dropping');
      if (latest.group_activity < prev.group_activity && latest.traffic < prev.traffic) looksOff.push('Low group activity + dropping traffic');
      if (latest.biggest_bottleneck && prev.biggest_bottleneck && latest.biggest_bottleneck === prev.biggest_bottleneck) looksOff.push('Same bottleneck repeating');

      if (Number(latest.mrr) <= Number(prev.mrr)) focus.push('MRR is flat — push growth levers');
      if (Number(latest.retention) < 92) focus.push('Retention below 92% — engage existing members');
      if (latest.discovery > prev.discovery && latest.traffic <= prev.traffic) focus.push('Discovery up but traffic flat — check landing page');
    }

    if (changed.length === 0) changed.push('No previous data to compare');
    if (looksOff.length === 0) looksOff.push('Nothing flagged — looking good! 🎉');
    if (focus.length === 0) focus.push('Keep executing your current plan');

    return { changed, looksOff, focus };
  }, [latest, prev]);

  if (!latest) return null;

  return (
    <div className="space-y-4">
      {/* CEO Notes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="memphis-card-coral p-4">
          <h4 className="font-display font-bold text-sm mb-2">🏆 Biggest Win</h4>
          <p className="text-sm font-body text-foreground">{latest.biggest_win || 'Not recorded'}</p>
        </div>
        <div className="memphis-card-teal p-4">
          <h4 className="font-display font-bold text-sm mb-2">🚧 Bottleneck</h4>
          <p className="text-sm font-body text-foreground">{latest.biggest_bottleneck || 'Not recorded'}</p>
        </div>
        <div className="memphis-card-yellow p-4">
          <h4 className="font-display font-bold text-sm mb-2">🎯 Real Priority</h4>
          <p className="text-sm font-body text-foreground">{latest.real_priority || 'Not recorded'}</p>
        </div>
      </div>

      {/* Signal Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="memphis-card p-4 border-t-4 border-t-secondary">
          <div className="flex items-center gap-2 mb-2">
            <Zap size={16} className="text-secondary" />
            <h4 className="font-display font-bold text-sm">What Changed</h4>
          </div>
          <ul className="text-xs font-body space-y-1">
            {signals.changed.map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
        <div className="memphis-card p-4 border-t-4 border-t-primary">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle size={16} className="text-primary" />
            <h4 className="font-display font-bold text-sm">What Looks Off</h4>
          </div>
          <ul className="text-xs font-body space-y-1">
            {signals.looksOff.map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
        <div className="memphis-card p-4 border-t-4 border-t-tertiary">
          <div className="flex items-center gap-2 mb-2">
            <Target size={16} className="text-tertiary" />
            <h4 className="font-display font-bold text-sm">What to Focus on Next</h4>
          </div>
          <ul className="text-xs font-body space-y-1">
            {signals.focus.map((s, i) => <li key={i}>• {s}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}
