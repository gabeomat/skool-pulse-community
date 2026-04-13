import type { LucideIcon } from 'lucide-react';

interface Props {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  tiltClass: string;
  accentColor: 'primary' | 'secondary' | 'tertiary';
}

const borderColors = {
  primary: 'border-t-primary',
  secondary: 'border-t-secondary',
  tertiary: 'border-t-tertiary',
};

const iconBg = {
  primary: 'bg-primary/20 text-foreground',
  secondary: 'bg-secondary/10 text-foreground',
  tertiary: 'bg-tertiary/20 text-foreground',
};

export default function KpiCard({ title, value, subtitle, icon: Icon, tiltClass, accentColor }: Props) {
  return (
    <div className={`memphis-card p-4 border-t-4 ${borderColors[accentColor]} ${tiltClass}`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-body font-medium text-muted-foreground uppercase tracking-wider">{title}</span>
        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${iconBg[accentColor]}`}>
          <Icon size={14} />
        </div>
      </div>
      <p className="text-2xl font-display font-bold text-foreground">{value}</p>
      {subtitle && <p className="text-xs text-muted-foreground mt-1">{subtitle}</p>}
    </div>
  );
}
