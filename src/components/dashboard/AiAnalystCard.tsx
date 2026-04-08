import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import type { DailyEntry } from '@/hooks/useDailyEntries';
import type { MonthlyEntry } from '@/hooks/useMonthlyEntries';
import type { Task } from '@/hooks/useTasks';
import { Brain, TrendingUp, Target, Lightbulb, Gauge } from 'lucide-react';
import { toast } from 'sonner';

interface CoachingData {
  weekly_summary: string;
  accountability_check: string;
  data_spotlight: string;
  coaching_tip: string;
  momentum_score: string;
}

interface Props {
  recentEntries: DailyEntry[];
  communityContext?: string;
  latestChurnPct?: number | null;
  monthlyEntries?: MonthlyEntry[];
  getTaskHistory: (days: number) => Promise<Task[]>;
}

export default function AiAnalystCard({ recentEntries, communityContext, latestChurnPct, monthlyEntries, getTaskHistory }: Props) {
  const { user } = useAuth();
  const [insight, setInsight] = useState<CoachingData | null>(null);
  const [loading, setLoading] = useState(false);
  const [cachedDate, setCachedDate] = useState<string | null>(null);

  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    if (!user) return;
    supabase
      .from('ai_insights')
      .select('insight_data')
      .eq('user_id', user.id)
      .eq('date', today)
      .eq('module', 'analyst')
      .maybeSingle()
      .then(({ data }) => {
        if (data?.insight_data) {
          setInsight(data.insight_data as unknown as CoachingData);
          setCachedDate(today);
        }
      });
  }, [user, today]);

  const generate = async () => {
    if (!user) return;
    setLoading(true);
    try {
      const last7 = recentEntries.slice(-7).map(e => ({
        date: e.date, mrr: e.mrr, retention: e.retention, members: e.members,
        traffic: e.traffic, discovery: e.discovery,
        profile_activity: e.profile_activity, group_activity: e.group_activity,
        one_thing: e.one_thing, biggest_win: e.biggest_win,
        biggest_bottleneck: e.biggest_bottleneck, real_priority: e.real_priority,
      }));

      const taskHistory = await getTaskHistory(7);
      const totalTasks = taskHistory.length;
      const completedTasks = taskHistory.filter(t => t.is_completed).length;
      const completionRate = totalTasks > 0 ? ((completedTasks / totalTasks) * 100).toFixed(1) : '0';

      const tasksByCategory: Record<string, { total: number; completed: number }> = {};
      taskHistory.forEach(t => {
        if (!tasksByCategory[t.category]) tasksByCategory[t.category] = { total: 0, completed: 0 };
        tasksByCategory[t.category].total++;
        if (t.is_completed) tasksByCategory[t.category].completed++;
      });

      const recentMonthly = (monthlyEntries || []).slice(-3).map(m => ({
        month: m.month, new_mrr: m.new_mrr, churn_revenue: m.churn_revenue,
      }));

      const { data, error } = await supabase.functions.invoke('ai-analyst', {
        body: {
          data: {
            community_context: communityContext || '',
            churn_pct: latestChurnPct ?? null,
            monthly_revenue: recentMonthly,
            daily_entries_7d: last7,
            task_summary: {
              total_tasks: totalTasks,
              completed_tasks: completedTasks,
              completion_rate: `${completionRate}%`,
              by_category: tasksByCategory,
            },
          },
        },
      });

      if (error) throw error;
      if (data.error) { toast.error(data.error); setLoading(false); return; }

      setInsight(data as CoachingData);
      setCachedDate(today);

      await supabase.from('ai_insights').upsert({
        user_id: user.id,
        date: today,
        module: 'analyst',
        insight_data: data,
      }, { onConflict: 'user_id,date,module' });
    } catch (e) {
      toast.error('Failed to generate coaching insights');
      console.error(e);
    }
    setLoading(false);
  };

  const getMomentumColor = (score: string) => {
    const num = parseInt(score);
    if (num >= 7) return 'text-green-600';
    if (num >= 4) return 'text-yellow-600';
    return 'text-destructive';
  };

  return (
    <div className="memphis-card p-5 border-t-4 border-t-secondary">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Brain size={18} className="text-secondary" />
          <h3 className="font-display font-bold text-lg">AI Coach</h3>
        </div>
        <button onClick={generate} disabled={loading} className="memphis-btn-primary text-xs">
          {loading ? 'Analyzing...' : insight ? 'Refresh Insights' : 'Get Weekly Insights'}
        </button>
      </div>

      {insight ? (
        <div className="space-y-3">
          <div className="bg-secondary/5 rounded-xl p-3 border border-secondary/20">
            <div className="flex items-center gap-1.5 mb-1">
              <TrendingUp size={13} className="text-secondary" />
              <span className="text-xs font-display font-bold">Weekly Summary</span>
            </div>
            <p className="text-xs font-body text-foreground">{insight.weekly_summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="bg-primary/5 rounded-xl p-3 border border-primary/20">
              <div className="flex items-center gap-1.5 mb-1">
                <Target size={13} className="text-primary" />
                <span className="text-xs font-display font-bold">Accountability Check</span>
              </div>
              <p className="text-xs font-body text-foreground">{insight.accountability_check}</p>
            </div>

            <div className="bg-accent/30 rounded-xl p-3 border border-accent-foreground/10">
              <div className="flex items-center gap-1.5 mb-1">
                <TrendingUp size={13} className="text-accent-foreground" />
                <span className="text-xs font-display font-bold">Data Spotlight</span>
              </div>
              <p className="text-xs font-body text-foreground">{insight.data_spotlight}</p>
            </div>

            <div className="bg-muted rounded-xl p-3 border border-muted-foreground/20">
              <div className="flex items-center gap-1.5 mb-1">
                <Lightbulb size={13} className="text-muted-foreground" />
                <span className="text-xs font-display font-bold">Coaching Tip</span>
              </div>
              <p className="text-xs font-body text-foreground">{insight.coaching_tip}</p>
            </div>

            <div className="bg-secondary/5 rounded-xl p-3 border border-secondary/20">
              <div className="flex items-center gap-1.5 mb-1">
                <Gauge size={13} className="text-secondary" />
                <span className="text-xs font-display font-bold">Momentum Score</span>
              </div>
              <p className={`text-xs font-body font-semibold ${getMomentumColor(insight.momentum_score)}`}>{insight.momentum_score}</p>
            </div>
          </div>
        </div>
      ) : (
        <p className="text-sm text-muted-foreground text-center py-6">
          Click "Get Weekly Insights" for an honest coaching analysis of your past 7 days.
        </p>
      )}
    </div>
  );
}
