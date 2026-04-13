import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useSettings } from '@/hooks/useSettings';
import { useDailyEntries } from '@/hooks/useDailyEntries';
import { useTasks } from '@/hooks/useTasks';
import { useMonthlyEntries } from '@/hooks/useMonthlyEntries';
import OverviewTab from '@/components/dashboard/OverviewTab';
import MetricsTab from '@/components/dashboard/MetricsTab';
import TasksTab from '@/components/dashboard/TasksTab';
import SettingsTab from '@/components/dashboard/SettingsTab';
import { LogOut, BarChart3, ClipboardList, CheckSquare, Settings } from 'lucide-react';

const tabs = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'metrics', label: 'Skool Metrics', icon: ClipboardList },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Dashboard() {
  const { signOut } = useAuth();
  const settingsHook = useSettings();
  const entriesHook = useDailyEntries();
  const tasksHook = useTasks();
  const monthlyHook = useMonthlyEntries();
  const [activeTab, setActiveTab] = useState('overview');

  const communityName = settingsHook.settings.community_name;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b-[2.5px] border-foreground bg-card px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-display font-bold text-foreground">
            📊 {communityName || 'Skool Tracker'}
          </h1>
        </div>
        <button onClick={signOut} className="memphis-btn-outline text-xs flex items-center gap-1.5 px-4 py-1.5">
          <LogOut size={14} /> Sign Out
        </button>
      </header>

      {/* Tab Bar */}
      <nav className="border-b-[2.5px] border-foreground bg-card overflow-x-auto">
        <div className="flex px-4">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-5 py-3 text-sm font-display font-semibold border-b-[3px] transition-colors whitespace-nowrap ${
                  active
                    ? 'border-primary text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon size={16} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Tab Content */}
      <main className="max-w-7xl mx-auto px-4 py-6">
        {activeTab === 'overview' && (
          <OverviewTab entries={entriesHook} settings={settingsHook} tasks={tasksHook} monthly={monthlyHook} />
        )}
        {activeTab === 'metrics' && (
          <MetricsTab entries={entriesHook} settings={settingsHook} monthly={monthlyHook} />
        )}
        {activeTab === 'tasks' && (
          <TasksTab tasks={tasksHook} />
        )}
        {activeTab === 'settings' && (
          <SettingsTab settings={settingsHook} entries={entriesHook} monthly={monthlyHook} />
        )}
      </main>
    </div>
  );
}
