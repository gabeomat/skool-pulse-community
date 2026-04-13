interface Props {
  current: number;
  goal: number;
}

export default function MrrGoalBar({ current, goal }: Props) {
  const pct = goal > 0 ? Math.min((current / goal) * 100, 100) : 0;

  return (
    <div className="memphis-card-yellow p-5">
      <div className="flex items-center justify-between mb-2">
        <h3 className="font-display font-bold text-lg">MRR Goal Progress</h3>
        <span className="font-body text-sm font-semibold">
          ${current.toLocaleString()} / ${goal.toLocaleString()}
        </span>
      </div>
      <div className="h-6 rounded-full border-[2px] border-foreground bg-muted overflow-hidden relative">
        <div
          className="h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${pct}%`,
            background: 'linear-gradient(90deg, hsl(var(--primary)), hsl(var(--tertiary)))',
          }}
        />
        <span className="absolute inset-0 flex items-center justify-center text-xs font-display font-bold text-foreground">
          {pct.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}
