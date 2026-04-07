import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import type { Tables } from '@/integrations/supabase/types';

export type Task = Tables<'tasks'>;

const DEFAULT_TASKS = [
  { label: 'Check community activity', category: 'daily_ops', weight: 1, sort_order: 0 },
  { label: 'Enter Skool metrics', category: 'daily_ops', weight: 1, sort_order: 1 },
  { label: 'Respond to member posts/DMs', category: 'daily_ops', weight: 2, sort_order: 2 },
  { label: 'Post in community', category: 'content_visibility', weight: 2, sort_order: 0 },
  { label: 'Create or schedule content', category: 'content_visibility', weight: 3, sort_order: 1 },
  { label: 'Review growth channels', category: 'growth_moves', weight: 2, sort_order: 0 },
  { label: 'Do one outreach action', category: 'growth_moves', weight: 3, sort_order: 1 },
  { label: 'Work on current project', category: 'product_value', weight: 3, sort_order: 0 },
  { label: 'Review member feedback', category: 'product_value', weight: 2, sort_order: 1 },
  { label: 'Build or ship something new', category: 'product_value', weight: 4, sort_order: 2 },
];

export function useTasks() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTasksForDate = useCallback(async (date: string) => {
    if (!user) return;
    setLoading(true);
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', date)
      .order('sort_order', { ascending: true });

    if (!data || data.length === 0) {
      const inserts = DEFAULT_TASKS.map(t => ({
        ...t,
        user_id: user.id,
        date,
        is_default: true,
        is_completed: false,
      }));
      await supabase.from('tasks').insert(inserts);
      const { data: newData } = await supabase
        .from('tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('date', date)
        .order('sort_order', { ascending: true });
      setTasks(newData || []);
    } else {
      setTasks(data);
    }
    setLoading(false);
  }, [user]);

  const toggleTask = async (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    await supabase.from('tasks').update({ is_completed: !task.is_completed }).eq('id', taskId);
    setTasks(prev => prev.map(t => t.id === taskId ? { ...t, is_completed: !t.is_completed } : t));
  };

  const addTask = async (date: string, label: string, category: string, weight: number) => {
    if (!user) return;
    const maxSort = Math.max(0, ...tasks.filter(t => t.category === category).map(t => t.sort_order));
    await supabase.from('tasks').insert({
      user_id: user.id, date, label, category, weight, sort_order: maxSort + 1,
      is_default: false, is_completed: false,
    });
    await fetchTasksForDate(date);
  };

  const removeTask = async (taskId: string) => {
    await supabase.from('tasks').delete().eq('id', taskId);
    setTasks(prev => prev.filter(t => t.id !== taskId));
  };

  const getTaskHistory = useCallback(async (days: number) => {
    if (!user) return [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    const { data } = await supabase
      .from('tasks')
      .select('*')
      .eq('user_id', user.id)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: false });
    return data || [];
  }, [user]);

  return { tasks, loading, fetchTasksForDate, toggleTask, addTask, removeTask, getTaskHistory };
}
