import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  trend?: {
    value: string;
    isPositive: boolean;
    label?: string;
  };
  accentColor?: 'emerald' | 'blue' | 'purple' | 'amber' | 'rose';
  onClick?: () => void;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  accentColor = 'emerald',
  onClick,
}) => {
  const getAccentStyles = () => {
    switch (accentColor) {
      case 'blue':
        return {
          iconBg: 'bg-blue-500/15 text-blue-400 border-blue-500/30',
          glow: 'group-hover:border-blue-500/40',
        };
      case 'purple':
        return {
          iconBg: 'bg-purple-500/15 text-purple-400 border-purple-500/30',
          glow: 'group-hover:border-purple-500/40',
        };
      case 'amber':
        return {
          iconBg: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
          glow: 'group-hover:border-amber-500/40',
        };
      case 'rose':
        return {
          iconBg: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
          glow: 'group-hover:border-rose-500/40',
        };
      default:
        return {
          iconBg: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
          glow: 'group-hover:border-emerald-500/40',
        };
    }
  };

  const accent = getAccentStyles();

  return (
    <div
      onClick={onClick}
      className={`glass-panel glass-panel-hover rounded-2xl p-5 relative overflow-hidden group ${
        onClick ? 'cursor-pointer' : ''
      }`}
    >
      <div className="flex items-start justify-between">
        <div className="space-y-1">
          <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">{title}</p>
          <h3 className="text-2xl font-bold tracking-tight text-white">{value}</h3>
        </div>
        <div className={`p-3 rounded-xl border ${accent.iconBg} transition-transform group-hover:scale-110 duration-200`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
        {subtitle && <span>{subtitle}</span>}
        {trend && (
          <span
            className={`inline-flex items-center gap-1 font-medium ${
              trend.isPositive ? 'text-emerald-400' : 'text-rose-400'
            }`}
          >
            <span>{trend.isPositive ? '↑' : '↓'} {trend.value}</span>
            {trend.label && <span className="text-slate-500 font-normal">({trend.label})</span>}
          </span>
        )}
      </div>
    </div>
  );
};
