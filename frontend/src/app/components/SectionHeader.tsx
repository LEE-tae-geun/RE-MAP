import { ArrowRight } from 'lucide-react';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <div className="flex items-end justify-between mb-6 transition-colors duration-200">
      <div>
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 dark:text-white mb-1 transition-colors">{title}</h2>
        {subtitle && (
          <p className="text-gray-600 dark:text-gray-400 transition-colors">{subtitle}</p>
        )}
      </div>
      
      {action && (
        <button 
          onClick={action.onClick}
          className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-semibold hover:gap-3 transition-all group"
        >
          <span>{action.label}</span>
          <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
        </button>
      )}
    </div>
  );
}