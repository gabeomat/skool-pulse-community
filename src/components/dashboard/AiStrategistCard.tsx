import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { DailyEntry } from '@/hooks/useDailyEntries';
import type { MonthlyEntry } from '@/hooks/useMonthlyEntries';
import { Sparkles, AlertTriangle, ArrowRight, XCircle } from 'lucide-react';
import { toast } from 'sonner';

interface InsightData {
  main_insight: string;
  biggest_risk: string;
  best_next_move: string;
  deprioritize: string;
}

interface Props {
  entry: DailyEntry;
  recentEntries: DailyEntry[];
  communityContext?: string;
  latestChurnPct?: number | null;
  monthlyEntries?: MonthlyEntry[];
}

export default function AiStrategistCard({ entry, recentEntries, communityContext, latestChurnPct, monthlyEntries }: Props) {
  const { user } = useAuth();
  const [insight, setInsight] = useState<InsightData | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    supabase
      .from('ai_insights')
      .select('insight_data')
      .eq('user_id', user.id)
      .eq('date', entry.date)
      .eq('module', 'strategist')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.insight_data) {
          setInsight(data.insight_data as unknown as InsightData);
        } else {
          setInsight(null);
        }
      });
  }, [user, entry.date]);

  const generate = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const last5 = recentEntries.slice(-5).map(e => ({
        date: e.date, mrr: e.mrr, retention: e.retention, members: e.members,
        traffic: e.traffic, discovery: e.discovery,
        profile_activity: e.profile_activity, group_activity: e.group_activity,
      }));

      const recentMonthly = (monthlyEntries || []).slice(-3).map(m => ({
        month: m.month, new_mrr: m.new_mrr, churn_revenue: m.churn_revenue,
      }));

      const { data, error } = await supabase.functions.invoke('ai-strategist', {
        body: {
          data: {
            community_context: communityContext || '',
            churn_pct: latestChurnPct ?? null,
            monthly_revenue: recentMonthly,
            today: {
              date: entry.date, mrr: entry.mrr, retention: entry.retention,
              members: entry.members, traffic: entry.traffic, discovery: entry.discovery,
              profile_activity: entry.profile_activity, group_activity: entry.group_activity,
              one_thing: entry.one_thing, biggest_win: entry.biggest_win,
              biggest_bottleneck: entry.biggest_bottleneck, real_priority: entry.real_priority,
            },
            trend_5d: last5,
          },
        },
      });

      if (error) throw error;

      if (data.error) {
        toast.error(data.error);
        setLoading(false);
        return;
      }

      setInsight(data as InsightData);

      await supabase.from('ai_insights').upsert({
        user_id: user.id,
        date: entry.date,
        module: 'strategist',
        insight_data: data,
      }, { onConflict: 'user_id,date,module' });
    } catch (e) {
      toast.error('Failed to generate insight');
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="memphis-card p-5 border-t-4 border-t-primary">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Sparkles size={18} className="text-primary" />
          <h3 className="font-display font-bold text-lg">AI Strategist</h3>
        </div>
        <button onClick={generate} disabled={loading} className="memphis-btn-primary text-xs">
          {loading ? 'Thinking...' : insight ? 'Regenerate' : 'Generate Insight'}
        </button>
      </div>

      {insight ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="bg-secondary/5 rounded-xl p-3 border border-secondary/20">
            <div className="flex items-center gap-1.5 mb-1">
              <Sparkles size={13} className="text-secondary" />
              <span className="text-xs font-display font-bold">Main Insight</span>
            </div>
            <p className="text-xs font-body text-foreground">{insight.main_insight}</p>
          </div>
          <div className="bg-destructive/5 rounded-xl p-3 border border-destructive/20">
            <div className="flex items-center gap-1.5 mb-1">
              <AlertTriangle size={13} className="text-destructive" />
              <span className="text-xs font-display font-bold">Biggest Risk</span>
            </div>
            <p className="text-xs font-body text-foreground">{insight.biggest_risk}</p>
          </div>
          <div className="bg-primary/5 rounded-xl p-3 border border-primary/20">
            <div className="flex items-center gap-1.5 mb-1">
              <ArrowRight size={13} className="text-primary" />
              <span className="text-xs font-display font-bold">Best Next Move</span>
            </div>
            <p className="text-xs font-body text-foreground">{insight.best_next_move}</p>
          </div>
          <div className="bg-muted rounded-xl p-3 border border-muted-foreground/20">
            <div className="flex items-center gap-1.5 mb-1">
              <XCircle size={13} className="text-muted-foreground" />
              <span className="text-xs font-display font-bold">Deprioritize</span>
            </div>
            <p className="text-xs font-body text-foreground">{insight.deprioritize}</p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-6">
          Click "Generate Insight" to get AI-powered strategic analysis of today's data.
        </p>
      )}
    </div>
  );
}
