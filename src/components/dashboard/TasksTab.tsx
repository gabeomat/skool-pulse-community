import { useState, useEffect, useMemo, useCallback } from 'react';
import type { useTasks, Task } from '@/hooks/useTasks';
import { Settings, Pencil, Rocket, Hammer, Plus, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { toast } from 'sonner';

interface Props {
  tasks: ReturnType<typeof useTasks>;
}

const CATEGORIES = [
  { id: 'daily_ops', label: 'Daily Ops', icon: Settings, color: 'primary' },
  { id: 'content_visibility', label: 'Content & Visibility', icon: Pencil, color: 'secondary' },
  { id: 'growth_moves', label: 'Growth Moves', icon: Rocket, color: 'tertiary' },
  { id: 'product_value', label: 'Product & Value', icon: Hammer, color: 'primary' },
] as const;

function formatDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  return d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
}

function todayStr() {
  return new Date().toISOString().split('T')[0];
}

function shiftDate(dateStr: string, days: number) {
  const d = new Date(dateStr + 'T12:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export default function TasksTab({ tasks }: Props) {
  const { tasks: dayTasks, loading, fetchTasksForDate, toggleTask, addTask, removeTask, getTaskHistory } = tasks;
  const [currentDate, setCurrentDate] = useState(todayStr());
  const [newLabel, setNewLabel] = useState('');
  const [newCat, setNewCat] = useState('daily_ops');
  const [newWeight, setNewWeight] = useState(1);
  const [history, setHistory] = useState<Task[]>([]);

  useEffect(() => { fetchTasksForDate(currentDate); }, [currentDate, fetchTasksForDate]);

  useEffect(() => {
    getTaskHistory(35).then(data => setHistory(data || []));
  }, [dayTasks, getTaskHistory]);

  const totalTasks = dayTasks.length;
  const doneTasks = dayTasks.filter(t => t.is_completed).length;
  const maxWeighted = dayTasks.reduce((s, t) => s + t.weight, 0);
  const doneWeighted = dayTasks.filter(t => t.is_completed).reduce((s, t) => s + t.weight, 0);
  const weightedPct = maxWeighted > 0 ? Math.round((doneWeighted / maxWeighted) * 100) : 0;

  const handleAdd = async () => {
    if (!newLabel.trim()) return;
    await addTask(currentDate, newLabel.trim(), newCat, newWeight);
    setNewLabel('');
    toast.success('Task added');
  };

  // Heatmap data
  const heatmapData = useMemo(() => {
    const today = new Date();
    const days: Array<{ date: string; score: number; max: number }> = [];
    for (let i = 34; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      const dayHistTasks = history.filter(t => t.date === dateStr);
      const score = dayHistTasks.filter(t => t.is_completed).reduce((s, t) => s + t.weight, 0);
      const max = dayHistTasks.reduce((s, t) => s + t.weight, 0);
      days.push({ date: dateStr, score, max });
    }
    return days;
  }, [history]);

  const maxScore = Math.max(1, ...heatmapData.map(d => d.score));

  // Recent history table (14 days)
  const recentHistory = useMemo(() => {
    const grouped: Record<string, Task[]> = {};
    history.forEach(t => {
      if (!grouped[t.date]) grouped[t.date] = [];
      grouped[t.date].push(t);
    });
    return Object.entries(grouped)
      .sort(([a], [b]) => b.localeCompare(a))
      .slice(0, 14)
      .map(([date, tasks]) => {
        const done = tasks.filter(t => t.is_completed).length;
        const total = tasks.length;
        const maxW = tasks.reduce((s, t) => s + t.weight, 0);
        const doneW = tasks.filter(t => t.is_completed).reduce((s, t) => s + t.weight, 0);
        return { date, done, total, weightedPct: maxW > 0 ? Math.round((doneW / maxW) * 100) : 0, impact: doneW, completed: tasks.filter(t => t.is_completed).map(t => t.label) };
      });
  }, [history]);

  return (
    <div className="space-y-6">
      {/* Date Navigation */}
      <div className="flex items-center justify-center gap-4">
        <button onClick={() => setCurrentDate(shiftDate(currentDate, -1))} className="memphis-btn-outline px-3 py-1.5"><ChevronLeft size={16} /></button>
        <div className="text-center">
          <h2 className="font-display font-bold text-2xl">{formatDate(currentDate)}</h2>
        </div>
        <button onClick={() => setCurrentDate(shiftDate(currentDate, 1))} className="memphis-btn-outline px-3 py-1.5"><ChevronRight size={16} /></button>
        {currentDate !== todayStr() && (
          <button onClick={() => setCurrentDate(todayStr())} className="memphis-btn-primary text-xs px-4 py-1.5">Today</button>
        )}
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="memphis-card-coral p-4 text-center">
          <p className="text-3xl font-display font-bold">{doneTasks}</p>
          <p className="text-xs font-body text-muted-foreground">Tasks Done</p>
        </div>
        <div className="memphis-card-teal p-4 text-center">
          <p className="text-3xl font-display font-bold">{totalTasks}</p>
          <p className="text-xs font-body text-muted-foreground">Total Tasks</p>
        </div>
        <div className="memphis-card-yellow p-4 text-center">
          <p className="text-3xl font-display font-bold">{weightedPct}%</p>
          <p className="text-xs font-body text-muted-foreground">Weighted %</p>
        </div>
        <div className="memphis-card p-4 text-center border-t-4 border-t-primary">
          <p className="text-3xl font-display font-bold">{doneWeighted}</p>
          <p className="text-xs font-body text-muted-foreground">Impact Score</p>
        </div>
      </div>

      {/* Task Categories */}
      {loading ? (
        <p className="text-center text-muted-foreground">Loading tasks...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const catTasks = dayTasks.filter(t => t.category === cat.id);
            const cardClass = cat.color === 'primary' ? 'memphis-card-coral' : cat.color === 'secondary' ? 'memphis-card-teal' : cat.color === 'tertiary' ? 'memphis-card-yellow' : 'memphis-card';
            return (
              <div key={cat.id} className={`${cardClass} p-4`}>
                <div className="flex items-center gap-2 mb-3">
                  <Icon size={16} />
                  <h4 className="font-display font-bold text-sm">{cat.label}</h4>
                </div>
                <div className="space-y-2">
                  {catTasks.map(task => (
                    <div key={task.id} className="flex items-center gap-2 group">
                      <input
                        type="checkbox"
                        checked={task.is_completed}
                        onChange={() => toggleTask(task.id)}
                        className="w-4 h-4 rounded border-2 border-foreground accent-primary"
                      />
                      <span className={`text-sm font-body flex-1 ${task.is_completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                        {task.label}
                      </span>
                      <span className="text-[10px] font-body bg-muted px-1.5 py-0.5 rounded-full text-muted-foreground">×{task.weight}</span>
                      {!task.is_default && (
                        <button onClick={() => removeTask(task.id)} className="opacity-0 group-hover:opacity-100 text-destructive"><X size={14} /></button>
                      )}
                    </div>
                  ))}
                  {catTasks.length === 0 && <p className="text-xs text-muted-foreground">No tasks</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Custom Task */}
      <div className="memphis-card p-4">
        <h4 className="font-display font-bold text-sm mb-3">Add Custom Task</h4>
        <div className="flex flex-wrap gap-2 items-end">
          <input
            value={newLabel} onChange={e => setNewLabel(e.target.value)}
            className="memphis-input text-sm flex-1 min-w-[200px]"
            placeholder="Task name..."
            onKeyDown={e => e.key === 'Enter' && handleAdd()}
          />
          <select value={newCat} onChange={e => setNewCat(e.target.value)} className="memphis-input text-sm">
            {CATEGORIES.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
          <select value={newWeight} onChange={e => setNewWeight(Number(e.target.value))} className="memphis-input text-sm w-20">
            {[1, 2, 3, 4, 5].map(w => <option key={w} value={w}>×{w}</option>)}
          </select>
          <button onClick={handleAdd} className="memphis-btn-secondary text-xs flex items-center gap-1">
            <Plus size={14} /> Add
          </button>
        </div>
      </div>

      {/* Impact Heatmap */}
      <div className="memphis-card-teal p-5">
        <h3 className="font-display font-bold text-sm mb-3">Impact Heatmap (35 days)</h3>
        <div className="grid grid-cols-7 gap-1.5">
          {heatmapData.map(d => {
            const intensity = d.score > 0 ? Math.max(0.15, d.score / maxScore) : 0;
            const isToday = d.date === todayStr();
            return (
              <div
                key={d.date}
                className={`aspect-square rounded-md border ${isToday ? 'ring-2 ring-primary ring-offset-1' : 'border-foreground/20'}`}
                style={{ backgroundColor: intensity > 0 ? `hsl(174 57% 39% / ${intensity})` : 'hsl(var(--muted))' }}
                title={`${d.date}: Impact ${d.score}/${d.max}`}
              />
            );
          })}
        </div>
      </div>

      {/* Recent History */}
      <div className="memphis-card overflow-hidden">
        <h3 className="font-display font-bold text-sm p-4 pb-2">Recent History (14 days)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-xs font-body">
            <thead><tr className="bg-muted">
              {['Date', 'Done', 'Total', 'Weighted%', 'Impact', 'Completed Tasks'].map(h => (
                <th key={h} className="px-3 py-2 text-left font-semibold">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {recentHistory.map(r => (
                <tr key={r.date} className="border-t border-muted">
                  <td className="px-3 py-2">{r.date}</td>
                  <td className="px-3 py-2">{r.done}</td>
                  <td className="px-3 py-2">{r.total}</td>
                  <td className="px-3 py-2">{r.weightedPct}%</td>
                  <td className="px-3 py-2">{r.impact}</td>
                  <td className="px-3 py-2 max-w-[300px] truncate">{r.completed.join(', ') || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentHistory.length === 0 && <p className="text-center text-muted-foreground text-sm py-8">No task history yet.</p>}
        </div>
      </div>
    </div>
  );
}
