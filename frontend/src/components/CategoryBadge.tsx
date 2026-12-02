import React from 'react';
import { 
  Utensils, ShoppingBag, Car, Zap, Film, 
  BookOpen, HeartPulse, Home, ArrowDownLeft, 
  TrendingUp, Repeat, Tag 
} from 'lucide-react';

interface CategoryBadgeProps {
  category: string;
  confidence?: number;
  showConfidence?: boolean;
}

export const getCategoryConfig = (category: string) => {
  switch (category) {
    case 'Food & Dining':
      return { bg: 'bg-amber-500/15', text: 'text-amber-400', border: 'border-amber-500/30', icon: Utensils };
    case 'Groceries':
      return { bg: 'bg-emerald-500/15', text: 'text-emerald-400', border: 'border-emerald-500/30', icon: ShoppingBag };
    case 'Transportation':
      return { bg: 'bg-cyan-500/15', text: 'text-cyan-400', border: 'border-cyan-500/30', icon: Car };
    case 'Shopping':
      return { bg: 'bg-purple-500/15', text: 'text-purple-400', border: 'border-purple-500/30', icon: ShoppingBag };
    case 'Bills & Utilities':
      return { bg: 'bg-blue-500/15', text: 'text-blue-400', border: 'border-blue-500/30', icon: Zap };
    case 'Entertainment':
      return { bg: 'bg-rose-500/15', text: 'text-rose-400', border: 'border-rose-500/30', icon: Film };
    case 'Education':
      return { bg: 'bg-indigo-500/15', text: 'text-indigo-400', border: 'border-indigo-500/30', icon: BookOpen };
    case 'Healthcare':
      return { bg: 'bg-red-500/15', text: 'text-red-400', border: 'border-red-500/30', icon: HeartPulse };
    case 'Rent':
      return { bg: 'bg-orange-500/15', text: 'text-orange-400', border: 'border-orange-500/30', icon: Home };
    case 'Income':
      return { bg: 'bg-teal-500/15', text: 'text-teal-400', border: 'border-teal-500/30', icon: ArrowDownLeft };
    case 'Savings & Investments':
      return { bg: 'bg-green-500/15', text: 'text-green-400', border: 'border-green-500/30', icon: TrendingUp };
    case 'Subscriptions':
      return { bg: 'bg-fuchsia-500/15', text: 'text-fuchsia-400', border: 'border-fuchsia-500/30', icon: Repeat };
    default:
      return { bg: 'bg-slate-500/15', text: 'text-slate-400', border: 'border-slate-500/30', icon: Tag };
  }
};

export const CategoryBadge: React.FC<CategoryBadgeProps> = ({ 
  category, 
  confidence, 
  showConfidence = false 
}) => {
  const config = getCategoryConfig(category);
  const Icon = config.icon;

  return (
    <div className="inline-flex items-center gap-1.5">
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}>
        <Icon className="w-3 h-3" />
        {category}
      </span>
      {showConfidence && confidence !== undefined && (
        <span 
          title={`AI Categorization Confidence: ${Math.round(confidence * 100)}%`}
          className={`text-[10px] px-1.5 py-0.5 rounded font-mono border ${
            confidence >= 0.85 
              ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800/40' 
              : 'bg-amber-950/60 text-amber-400 border-amber-800/40'
          }`}
        >
          {Math.round(confidence * 100)}% AI
        </span>
      )}
    </div>
  );
};
